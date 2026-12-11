import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  ProjectItem,
  TestimonialItem,
  WebsiteSettings,
} from '../types/solmonix';
import {
  DEFAULT_PROJECTS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS,
} from '../data/defaults';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function toIsoString(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Public Data Loaders
// ---------------------------------------------------------------------------
export async function fetchSiteSettings(): Promise<WebsiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'main'));
    if (!snap.exists()) {
      return DEFAULT_SITE_SETTINGS;
    }
    const data = snap.data();
    const legacyPortrait = '/src/assets/images/about_founder_portrait_1796646122537.jpg';
    const founderPortraitUrl =
      !data.founderPortraitUrl || data.founderPortraitUrl === legacyPortrait
        ? DEFAULT_SITE_SETTINGS.founderPortraitUrl
        : data.founderPortraitUrl;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
      founderPortraitUrl,
      updatedAt: toIsoString(data.updatedAt),
    } as WebsiteSettings;
  } catch (error) {
    console.warn('Using default site settings fallback:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchPublishedProjects(): Promise<ProjectItem[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('published', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_PROJECTS.filter((p) => p.published);
    }
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      } as ProjectItem;
    });
    const guaranteedSites: Array<{ id: string; host: string }> = [
      { id: 'estately-vacation-design', host: 'vacationdesign.vercel.app' },
      { id: 'veyora-profesional-design', host: 'profesionaldesign.vercel.app' },
    ];
    for (const site of guaranteedSites) {
      const fallbackItem = DEFAULT_PROJECTS.find((p) => p.id === site.id);
      if (
        fallbackItem &&
        !items.some(
          (p) =>
            p.id === fallbackItem.id ||
            p.liveUrl?.toLowerCase().includes(site.host)
        )
      ) {
        items.unshift(fallbackItem);
      }
    }
    return items.sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
  } catch (error) {
    console.warn('Using default projects fallback:', error);
    return DEFAULT_PROJECTS.filter((p) => p.published);
  }
}

export async function fetchPublishedTestimonials(): Promise<TestimonialItem[]> {
  const path = 'testimonials';
  try {
    const q = query(
      collection(db, path),
      where('published', '==', true),
      limit(20)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_TESTIMONIALS.filter((t) => t.published);
    }
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      } as TestimonialItem;
    });
    return items.sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
  } catch (error) {
    console.warn('Using default testimonials fallback:', error);
    return DEFAULT_TESTIMONIALS.filter((t) => t.published);
  }
}

// ---------------------------------------------------------------------------
// Public Inquiry Submission
// ---------------------------------------------------------------------------
export interface CreateInquiryPayload {
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  serviceRequired: string;
  budget: string;
  timeline: string;
  description: string;
  attachmentName: string;
  attachmentUrl: string;
  source: 'contact_form' | 'project_assistant';
}

class InquiryTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InquiryTimeoutError';
  }
}

function sanitizeAttachmentUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().slice(0, 1500);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return '';
}

export async function submitClientInquiry(payload: CreateInquiryPayload): Promise<string> {
  const fullName = payload.fullName.trim().slice(0, 120);
  const email = payload.email.trim().slice(0, 160);
  const phone = payload.phone.trim().slice(0, 40);
  const businessName = payload.businessName.trim().slice(0, 140);
  const serviceRequired = payload.serviceRequired.trim().slice(0, 80);
  const budget = payload.budget.trim().slice(0, 80);
  const timeline = payload.timeline.trim().slice(0, 80);
  const description = payload.description.trim().slice(0, 4000);
  const attachmentName = payload.attachmentName.trim().slice(0, 200);
  const attachmentUrl = sanitizeAttachmentUrl(payload.attachmentUrl || '');

  if (fullName.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (email.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (phone.length < 5 || phone.replace(/\D/g, '').length < 7) {
    throw new Error('Please enter a valid telephone or WhatsApp number (at least 7 digits).');
  }
  if (serviceRequired.length < 2) {
    throw new Error('Please select a service for your project.');
  }
  if (!budget || !timeline) {
    throw new Error('Please choose an estimated budget and timeline.');
  }
  if (description.length < 10) {
    throw new Error('Please describe your project requirements (at least 10 characters).');
  }

  const inquiryId = makeSafeId('inq');
  const path = `inquiries/${inquiryId}`;

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const writePromise = setDoc(doc(db, 'inquiries', inquiryId), {
      fullName,
      email,
      phone,
      businessName,
      serviceRequired,
      budget,
      timeline,
      description,
      attachmentName,
      attachmentUrl,
      source: payload.source,
      status: 'New',
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(
          new InquiryTimeoutError(
            'Connection timed out while saving your inquiry. Please check your network and try again, or send your brief directly via WhatsApp.'
          )
        );
      }, 15000);
    });

    await Promise.race([writePromise, timeoutPromise]);
    return inquiryId;
  } catch (error) {
    if (error instanceof InquiryTimeoutError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

// ---------------------------------------------------------------------------
// File Upload & AI Assistant API Helpers (Safe JSON Handling)
// ---------------------------------------------------------------------------
export class BackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

export function extractReadableError(err: unknown, fallback: string): string {
  if (!err) return fallback;
  const raw = err instanceof Error ? err.message : String(err);
  if (!raw) return fallback;

  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        if (parsed.error.toLowerCase().includes('missing or insufficient permissions')) {
          return 'Permission denied by Cloud Firestore security rules.';
        }
        return parsed.error;
      }
    } catch {
      // Not valid JSON, fall through
    }
  }
  return raw;
}

const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.pdf',
  '.mp4',
  '.webm',
  '.txt',
  '.docx',
]);

export function validateUploadFileClient(file: File): string | null {
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > 8 * 1024 * 1024) {
    return 'File size must be 8 MB or smaller.';
  }
  const dotIdx = file.name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';
  if (ext && !ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
    return 'Unsupported file format. Please upload PNG, JPG, WEBP, GIF, PDF, DOCX, TXT, MP4, or WEBM.';
  }
  return null;
}

async function safeParseJson<T extends { error?: string; code?: string }>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text();

  let parsed: T | null = null;
  if (rawText && (contentType.includes('application/json') || rawText.trim().startsWith('{'))) {
    try {
      parsed = JSON.parse(rawText) as T;
    } catch {
      parsed = null;
    }
  }

  if (!parsed) {
    if (
      res.status === 404 ||
      res.status === 405 ||
      rawText.toLowerCase().includes('could not be found') ||
      rawText.trim().startsWith('<')
    ) {
      throw new BackendUnavailableError(
        'This server endpoint is not active on this host. You can continue or send your brief directly via WhatsApp.'
      );
    }
    throw new Error(fallbackError);
  }

  if (parsed.code === 'READONLY_STORAGE') {
    throw new BackendUnavailableError(
      parsed.error || 'Direct disk upload is unavailable on read-only serverless hosting.'
    );
  }

  if (!res.ok) {
    throw new Error(parsed.error || fallbackError);
  }

  return parsed;
}

export async function uploadFileToServer(file: File): Promise<{
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}> {
  const clientError = validateUploadFileClient(file);
  if (clientError) {
    throw new Error(clientError);
  }

  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  let res: Response;
  try {
    res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        mimeType: file.type || 'application/octet-stream',
        dataBase64: base64,
      }),
    });
  } catch {
    throw new BackendUnavailableError(
      'Unable to reach the upload server. Please check your connection or continue without uploading.'
    );
  }

  return safeParseJson<{
    url: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    error?: string;
  }>(res, 'File upload failed.');
}

export async function sendAssistantChat(
  messages: { role: 'user' | 'assistant'; content: string }[],
  context?: { service?: string; businessName?: string; budget?: string; timeline?: string }
): Promise<string> {
  let res: Response;
  try {
    res = await fetch('/api/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, context }),
    });
  } catch {
    throw new Error('Unable to reach AI Advisor right now. You can continue using the guided steps.');
  }
  const data = await safeParseJson<{ reply: string; error?: string }>(
    res,
    'AI Advisor is unavailable right now.'
  );
  return data.reply;
}
