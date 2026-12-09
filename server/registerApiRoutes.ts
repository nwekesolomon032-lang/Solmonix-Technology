import express, { Express, NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'text/plain': '.txt',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

const PRIMARY_DATA_DIR = path.resolve(process.cwd(), '.data');
const TMP_DATA_DIR = path.resolve('/tmp', 'solmonix-data');
const PASSCODE_COOKIE_NAME = 'solmonix_cms_pwd';

let cachedSessionSecret: string | null = null;

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  if (cachedSessionSecret) {
    return cachedSessionSecret;
  }

  for (const dir of [PRIMARY_DATA_DIR, TMP_DATA_DIR]) {
    try {
      const keyFile = path.resolve(dir, 'session.key');
      if (!keyFile.startsWith(dir + path.sep)) continue;
      if (fs.existsSync(keyFile)) {
        const stored = fs.readFileSync(keyFile, 'utf8').trim();
        if (stored.length >= 32) {
          cachedSessionSecret = stored;
          return stored;
        }
      }
    } catch {
      // Try next storage location
    }
  }

  const generated = crypto.randomBytes(32).toString('hex');
  for (const dir of [PRIMARY_DATA_DIR, TMP_DATA_DIR]) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      }
      const keyFile = path.resolve(dir, 'session.key');
      if (!keyFile.startsWith(dir + path.sep)) continue;
      fs.writeFileSync(keyFile, generated, { mode: 0o600 });
      cachedSessionSecret = generated;
      return generated;
    } catch {
      // Try next directory (e.g. read-only Vercel root falls back to /tmp)
    }
  }

  cachedSessionSecret = generated;
  return generated;
}

interface PasscodeRecord {
  salt: string;
  hash: string;
  tokenVersion: number;
  updatedAt?: string;
}

// Default CMS password: "12345678" (salted scrypt hash, immediately changeable in CMS)
const DEFAULT_PASSCODE_RECORD: PasscodeRecord = {
  salt: '15fccb1da374d5d768123f2606253a59',
  hash: '56794f80c28f6cc6df5f84044fe7b805e01a5af1b0ee131a661ca301d99819e4f531ec330d80e1252b294b84740ed8e83766ebc6ade43ed95f8780a7fbbd1f1d',
  tokenVersion: 1,
};

function isValidPasscodeRecord(raw: unknown): raw is PasscodeRecord {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Record<string, unknown>;
  return (
    typeof candidate.salt === 'string' &&
    typeof candidate.hash === 'string' &&
    candidate.salt.length >= 16 &&
    candidate.hash.length === 128 &&
    typeof candidate.tokenVersion === 'number' &&
    Number.isFinite(candidate.tokenVersion) &&
    candidate.tokenVersion >= 1
  );
}

function readPasscodeFromDir(dir: string): PasscodeRecord | null {
  try {
    const file = path.resolve(dir, 'admin-passcode.json');
    if (!file.startsWith(dir + path.sep)) return null;
    if (fs.existsSync(file)) {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (isValidPasscodeRecord(raw)) {
        return {
          salt: raw.salt,
          hash: raw.hash,
          tokenVersion: raw.tokenVersion,
          updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
        };
      }
    }
  } catch (err) {
    console.warn('Could not read admin passcode file:', err);
  }
  return null;
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
}

function readSignedPasscodeCookie(req: Request): PasscodeRecord | null {
  const raw = parseCookies(req)[PASSCODE_COOKIE_NAME];
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`pwd:${payloadB64}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (isValidPasscodeRecord(parsed)) {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        tokenVersion: parsed.tokenVersion,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function isHttpsRequest(req: Request): boolean {
  const xfProto = req.headers['x-forwarded-proto'];
  if (typeof xfProto === 'string' && xfProto.split(',')[0].trim() === 'https') {
    return true;
  }
  return Boolean(req.secure);
}

function setPasscodeCookie(req: Request, res: Response, record: PasscodeRecord): void {
  const payloadB64 = Buffer.from(
    JSON.stringify({
      salt: record.salt,
      hash: record.hash,
      tokenVersion: record.tokenVersion,
      updatedAt: record.updatedAt,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`pwd:${payloadB64}`)
    .digest('base64url');
  const value = encodeURIComponent(`${payloadB64}.${sig}`);
  const maxAge = 180 * 24 * 60 * 60;
  const attrs = [
    `${PASSCODE_COOKIE_NAME}=${value}`,
    'HttpOnly',
    'Path=/api/admin',
    `Max-Age=${maxAge}`,
  ];
  if (isHttpsRequest(req)) {
    attrs.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function readActivePasscodeRecord(req?: Request): PasscodeRecord {
  const candidates: PasscodeRecord[] = [DEFAULT_PASSCODE_RECORD];
  const primary = readPasscodeFromDir(PRIMARY_DATA_DIR);
  if (primary) candidates.push(primary);
  const tmp = readPasscodeFromDir(TMP_DATA_DIR);
  if (tmp) candidates.push(tmp);
  if (req) {
    const fromCookie = readSignedPasscodeCookie(req);
    if (fromCookie) candidates.push(fromCookie);
  }
  candidates.sort((a, b) => b.tokenVersion - a.tokenVersion);
  return candidates[0];
}

function writePasscodeRecord(record: PasscodeRecord): { ephemeral: boolean } {
  const dirs: { dir: string; ephemeral: boolean }[] = [
    { dir: PRIMARY_DATA_DIR, ephemeral: false },
    { dir: TMP_DATA_DIR, ephemeral: true },
  ];

  for (const target of dirs) {
    try {
      if (!fs.existsSync(target.dir)) {
        fs.mkdirSync(target.dir, { recursive: true, mode: 0o700 });
      }
      const resolved = path.resolve(target.dir, 'admin-passcode.json');
      if (!resolved.startsWith(target.dir + path.sep)) {
        continue;
      }
      fs.writeFileSync(resolved, JSON.stringify(record, null, 2), { mode: 0o600 });
      return { ephemeral: target.ephemeral };
    } catch {
      // Try next storage directory (e.g., read-only deployment falls back to /tmp)
    }
  }
  return { ephemeral: true };
}

function verifyPasswordAgainstRecord(candidate: string, record: PasscodeRecord): boolean {
  const derived = crypto.scryptSync(candidate, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function isSameOriginMutationAllowed(req: Request): boolean {
  if (!req.is('application/json')) return false;
  const origin = req.headers.origin;
  const host = req.get('host');
  if (typeof origin === 'string' && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

function issueAdminToken(tokenVersion: number): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      ver: tokenVersion,
      exp: expiresAt,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyAdminBearerToken(req: Request): boolean {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return false;
  const token = header.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    const currentRecord = readActivePasscodeRecord(req);
    return (
      decoded?.role === 'admin' &&
      typeof decoded?.exp === 'number' &&
      decoded.exp > Date.now() &&
      decoded?.ver === currentRecord.tokenVersion
    );
  } catch {
    return false;
  }
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 0, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  return entry.count < 15;
}

function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

let cachedFirebaseConfig: { projectId: string; firestoreDatabaseId: string } | null = null;

function getFirebaseProjectConfig(): { projectId: string; firestoreDatabaseId: string } | null {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;

  const envProjectId = process.env.FIREBASE_PROJECT_ID;
  const envDbId = process.env.FIREBASE_DATABASE_ID;
  if (envProjectId && envDbId) {
    cachedFirebaseConfig = { projectId: envProjectId, firestoreDatabaseId: envDbId };
    return cachedFirebaseConfig;
  }

  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(currentDir, '..', 'firebase-applet-config.json'),
  ];

  for (const cfgPath of candidatePaths) {
    try {
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
          projectId?: string;
          firestoreDatabaseId?: string;
        };
        if (parsed.projectId && parsed.firestoreDatabaseId) {
          cachedFirebaseConfig = {
            projectId: parsed.projectId,
            firestoreDatabaseId: parsed.firestoreDatabaseId,
          };
          return cachedFirebaseConfig;
        }
      }
    } catch {
      // Try next candidate path
    }
  }
  return null;
}

const SOLMONIX_SYSTEM_INSTRUCTION = `You are the SOLMONIX TECHNOLOGY Project Assistant, representing an independent Digital Solutions Specialist, Creative Designer, and Technology Professional with 4 years of professional experience.

Brand identity & services offered:
1. Website Design (conversion-focused UI/UX, responsive web design, interactive prototypes)
2. Website Development (modern React, Next.js, TypeScript, full-stack web apps, APIs, databases)
3. Graphic Design (marketing visuals, campaign creatives, social media kits, print & digital collateral)
4. Logo Design & Brand Identity (custom wordmarks, emblems, color systems, typography, brand guidelines)
5. AI Automation (workflow automation, LLM integrations, lead qualification bots, operational pipelines)
6. Data Analysis (KPI dashboards, spreadsheet/SQL cleanup, executive reporting, trend & conversion analysis)
7. Professional Video Editing (commercial promos, brand reels, color grading, motion graphics & pacing)

Direct contact channels:
- Email: solmonix.tech@gmail.com
- Primary Telephone & WhatsApp: +234 916 140 7826
- Alternative Telephone: +234 906 865 3628

Guidelines:
- Be concise, warm, confident, and consultative. Keep replies under 130 words unless the user asks for detailed breakdowns.
- Help visitors clarify which service fits their business problem, suggest realistic deliverables and timelines, and guide them to complete the step-by-step project inquiry workflow on the page.
- Never invent fake client testimonials, fake statistics, or guaranteed pricing without knowing scope.
- Never claim capabilities outside the 7 core services or pretend you are a large agency; position SOLMONIX TECHNOLOGY as a focused, high-craft independent digital solutions studio.`;

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

export function registerApiRoutes(app: Express): void {
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Serve compressed portfolio image assets stored in Cloud Firestore (works on Vercel read-only hosts)
  app.get('/api/media-asset/:assetId', async (req: Request, res: Response) => {
    const { assetId } = req.params;
    if (!assetId || !/^[a-zA-Z0-9_-]{1,128}$/.test(assetId)) {
      return res.status(400).json({ error: 'Invalid media asset identifier.' });
    }

    const fbConfig = getFirebaseProjectConfig();
    if (!fbConfig) {
      return res.status(503).json({ error: 'Media asset store is not configured.' });
    }

    try {
      const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        fbConfig.projectId
      )}/databases/${encodeURIComponent(
        fbConfig.firestoreDatabaseId
      )}/documents/media_assets/${encodeURIComponent(assetId)}`;

      const fsRes = await fetch(endpoint);
      if (fsRes.status === 404) {
        return res.status(404).json({ error: 'Media asset not found.' });
      }
      if (!fsRes.ok) {
        return res.status(502).json({ error: 'Failed to retrieve media asset.' });
      }

      const docJson = (await fsRes.json()) as {
        fields?: {
          dataUrl?: { stringValue?: string };
          mimeType?: { stringValue?: string };
        };
      };
      const dataUrl = docJson?.fields?.dataUrl?.stringValue || '';
      const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(
        dataUrl
      );
      if (!match) {
        return res.status(404).json({ error: 'Media asset payload invalid.' });
      }

      const mimeType = match[1];
      const buffer = Buffer.from(match[2], 'base64');

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'");
      return res.status(200).send(buffer);
    } catch (err) {
      console.error('Media asset proxy error:', err);
      return res.status(500).json({ error: 'Unable to load media asset.' });
    }
  });

  // CMS Password Authentication Routes (scrypt + timingSafeEqual + HMAC Bearer token)
  app.post('/api/admin/login', (req: Request, res: Response) => {
    if (!isSameOriginMutationAllowed(req)) {
      return res.status(403).json({ error: 'Cross-origin or invalid request format blocked.' });
    }

    const clientIp = req.ip || 'unknown';
    if (!checkLoginRateLimit(clientIp)) {
      return res.status(429).json({
        error: 'Too many login attempts. Please wait 15 minutes and try again.',
      });
    }

    const { password } = req.body ?? {};
    if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
      return res.status(400).json({ error: 'Please enter a valid password.' });
    }

    const activeRecord = readActivePasscodeRecord(req);
    if (!verifyPasswordAgainstRecord(password, activeRecord)) {
      recordFailedLogin(clientIp);
      return res.status(401).json({ error: 'Incorrect CMS password.' });
    }

    loginAttempts.delete(clientIp);
    if (activeRecord.tokenVersion > 1) {
      setPasscodeCookie(req, res, activeRecord);
    }
    const { token, expiresAt } = issueAdminToken(activeRecord.tokenVersion);
    return res.json({ token, expiresAt, envManaged: false });
  });

  app.get('/api/admin/session', (req: Request, res: Response) => {
    if (!verifyAdminBearerToken(req)) {
      return res.status(401).json({ authenticated: false });
    }
    return res.json({
      authenticated: true,
      envManaged: false,
    });
  });

  app.post('/api/admin/change-password', (req: Request, res: Response) => {
    if (!isSameOriginMutationAllowed(req)) {
      return res.status(403).json({ error: 'Cross-origin or invalid request format blocked.' });
    }

    const { currentPassword, newPassword } = req.body ?? {};
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      currentPassword.length === 0 ||
      newPassword.length < 6 ||
      newPassword.length > 128
    ) {
      return res.status(400).json({
        error: 'New password must be between 6 and 128 characters.',
      });
    }

    if (!verifyAdminBearerToken(req)) {
      return res.status(401).json({ error: 'CMS session expired. Please unlock again.' });
    }

    const currentRecord = readActivePasscodeRecord(req);
    if (!verifyPasswordAgainstRecord(currentPassword, currentRecord)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const newSalt = crypto.randomBytes(16).toString('hex');
    const newHash = crypto.scryptSync(newPassword, newSalt, 64).toString('hex');
    const nextRecord: PasscodeRecord = {
      salt: newSalt,
      hash: newHash,
      tokenVersion: currentRecord.tokenVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    const { ephemeral } = writePasscodeRecord(nextRecord);
    setPasscodeCookie(req, res, nextRecord);

    const { token, expiresAt } = issueAdminToken(nextRecord.tokenVersion);
    return res.json({ ok: true, token, expiresAt, ephemeral });
  });

  // Safe file upload endpoint for inquiry attachments and admin media library
  app.post('/api/upload', (req: Request, res: Response) => {
    try {
      const { filename, mimeType, dataBase64 } = req.body ?? {};
      if (
        typeof filename !== 'string' ||
        typeof mimeType !== 'string' ||
        typeof dataBase64 !== 'string'
      ) {
        return res.status(400).json({ error: 'Invalid upload payload.' });
      }

      const ext = ALLOWED_MIME_EXTENSIONS[mimeType.toLowerCase()];
      if (!ext) {
        return res.status(400).json({
          error:
            'Unsupported file type. Allowed formats: PNG, JPG, WEBP, GIF, PDF, MP4, WEBM, TXT, DOCX.',
        });
      }

      const cleanBase64 = dataBase64.includes(',')
        ? dataBase64.split(',').pop() || ''
        : dataBase64;
      const buffer = Buffer.from(cleanBase64, 'base64');

      if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
        return res.status(400).json({
          error: 'File must be between 1 byte and 8 MB.',
        });
      }

      try {
        if (!fs.existsSync(UPLOADS_DIR)) {
          fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        }
      } catch {
        return res.status(501).json({
          code: 'READONLY_STORAGE',
          error:
            'Direct disk upload is unavailable on read-only serverless hosting. Images will automatically optimize and store in Cloud Firestore.',
        });
      }

      const safeStem = path
        .basename(filename, path.extname(filename))
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40) || 'asset';
      const uniqueName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}_${safeStem}${ext}`;
      const resolvedPath = path.resolve(UPLOADS_DIR, uniqueName);

      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid file destination.' });
      }

      try {
        fs.writeFileSync(resolvedPath, buffer);
      } catch {
        return res.status(501).json({
          code: 'READONLY_STORAGE',
          error:
            'Direct disk upload is unavailable on read-only serverless hosting. Images will automatically optimize and store in Cloud Firestore.',
        });
      }

      return res.status(201).json({
        url: `/uploads/${uniqueName}`,
        filename: path.basename(filename).slice(0, 120),
        mimeType: mimeType.toLowerCase(),
        sizeBytes: buffer.length,
      });
    } catch (error) {
      console.error('Upload error:', error);
      return res.status(500).json({ error: 'Failed to store uploaded file.' });
    }
  });

  // AI-powered conversational project assistant (server-side Gemini API)
  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error:
          'AI Assistant is not configured yet. Please set GEMINI_API_KEY in environment secrets, or continue directly with the guided project inquiry steps.',
      });
    }

    try {
      const { messages, context } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
        return res.status(400).json({ error: 'Invalid conversation messages.' });
      }

      const sanitizedMessages: ChatMessageInput[] = messages
        .filter(
          (m): m is ChatMessageInput =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .map((m) => ({
          role: m.role,
          content: m.content.trim().slice(0, 2000),
        }));

      if (sanitizedMessages.length === 0) {
        return res.status(400).json({ error: 'Message content cannot be empty.' });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contextNote =
        context && typeof context === 'object'
          ? `\nCurrent client project draft context: Service=${String(context.service || 'Not selected yet')}, Business=${String(context.businessName || 'Not provided')}, Budget=${String(context.budget || 'Not selected')}, Timeline=${String(context.timeline || 'Not selected')}.`
          : '';

      const conversationPrompt = sanitizedMessages
        .map((m) => `${m.role === 'user' ? 'Client' : 'Assistant'}: ${m.content}`)
        .join('\n\n');

      const promptText = `${conversationPrompt}\n\nRespond to the client's latest message clearly and helpfully.`;
      const systemInstruction = SOLMONIX_SYSTEM_INSTRUCTION + contextNote;

      let response;
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: promptText,
          config: { systemInstruction },
        });
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        const isTransient =
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('429') ||
          msg.toLowerCase().includes('high demand') ||
          msg.toLowerCase().includes('overloaded');
        if (!isTransient) {
          throw primaryErr;
        }
        response = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: promptText,
          config: { systemInstruction },
        });
      }

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'Assistant returned an empty response.' });
      }

      return res.json({ reply });
    } catch (error) {
      console.error('Gemini assistant error:', error);
      let friendly = 'Assistant request failed. You can continue using the guided steps.';
      if (error instanceof Error && error.message) {
        const raw = error.message.trim();
        if (raw.startsWith('{')) {
          try {
            const parsed = JSON.parse(raw) as {
              error?: { code?: number; message?: string; status?: string };
            };
            if (parsed.error?.code === 503 || parsed.error?.status === 'UNAVAILABLE') {
              friendly =
                'AI Advisor is experiencing temporary high demand. Please try again in a moment, or continue directly with the guided project steps.';
            } else if (parsed.error?.message) {
              friendly = parsed.error.message;
            }
          } catch {
            friendly = raw;
          }
        } else {
          friendly = raw;
        }
      }
      return res.status(503).json({ error: friendly });
    }
  });

  // Ensure unknown /api/* routes return JSON instead of HTML fallback
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Ensure malformed JSON or payload-too-large errors on /api/* return clean JSON
  app.use(
    (
      err: { status?: number; type?: string; message?: string },
      req: Request,
      res: Response,
      next: NextFunction
    ) => {
      if (req.path.startsWith('/api/')) {
        const status = err.status || (err.type === 'entity.too.large' ? 413 : 400);
        const msg =
          err.type === 'entity.too.large'
            ? 'Uploaded payload exceeds server limit (maximum 8 MB).'
            : 'Invalid request payload.';
        return res.status(status).json({ error: msg });
      }
      return next(err);
    }
  );
}
