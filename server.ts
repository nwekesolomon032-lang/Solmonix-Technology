import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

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

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.use(express.json({ limit: '7mb' }));

  // Serve uploaded files safely with nosniff header
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      dotfiles: 'deny',
      setHeaders: (res, filePath) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        const ext = path.extname(filePath).toLowerCase();
        if (ext === '.pdf' || ext === '.docx' || ext === '.txt') {
          res.setHeader('Content-Disposition', 'attachment');
        }
      },
    })
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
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
          error: 'File must be between 1 byte and 4 MB.',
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

      fs.writeFileSync(resolvedPath, buffer);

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
          'AI Assistant is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets, or continue directly with the guided project inquiry steps.',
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

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${conversationPrompt}\n\nRespond to the client's latest message clearly and helpfully.`,
        config: {
          systemInstruction: SOLMONIX_SYSTEM_INSTRUCTION + contextNote,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'Assistant returned an empty response.' });
      }

      return res.json({ reply });
    } catch (error) {
      console.error('Gemini assistant error:', error);
      const message = error instanceof Error ? error.message : 'Assistant request failed.';
      return res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SOLMONIX TECHNOLOGY server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
