import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  AdminActivity,
  ClientInquiry,
  InquiryStatus,
  MediaCategory,
  MediaItem,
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
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Public & Admin Data Loaders
// ---------------------------------------------------------------------------
export async function fetchSiteSettings(): Promise<WebsiteSettings> {
  const path = 'site_settings/main';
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

  const relayPromise = fetch('/api/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: inquiryId,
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
    }),
  }).catch(() => null);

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

    await Promise.all([Promise.race([writePromise, timeoutPromise]), relayPromise]);
    return inquiryId;
  } catch (error) {
    const relayRes = await relayPromise;
    if (relayRes && relayRes.ok) {
      return inquiryId;
    }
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
// Admin Operations (Require Verified Admin Auth)
// ---------------------------------------------------------------------------
export async function logAdminActivity(
  action: string,
  target: string,
  actorEmail: string
): Promise<void> {
  const id = makeSafeId('act');
  try {
    await setDoc(doc(db, 'activities', id), {
      action: action.slice(0, 200),
      target: target.slice(0, 200),
      actorEmail: actorEmail.slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Activity log write skipped:', error);
  }
}

export async function adminFetchAllProjects(): Promise<ProjectItem[]> {
  const path = 'projects';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      } as ProjectItem;
    });
    return items.sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveProject(
  project: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  actorEmail: string
): Promise<string> {
  const isNew = !project.id;
  const projectId = (project.id || makeSafeId('proj')).replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `projects/${projectId}`;
  const rawSlug = (project.slug.trim() || project.title.trim())
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
  const safeSlug = rawSlug.length >= 2 ? rawSlug : `project-${Date.now()}`;

  const persistedThumb = await persistImageAssetIfDataUrl(project.thumbnailUrl.trim());
  const rawScreenshots = (project.screenshots || []).slice(0, 8);
  const persistedScreenshots = await Promise.all(
    rawScreenshots.map((shot) => persistImageAssetIfDataUrl(shot.trim()))
  );

  const cleanPayload = {
    title: project.title.trim().slice(0, 140),
    slug: safeSlug,
    category: project.category,
    shortDescription: project.shortDescription.trim().slice(0, 500),
    thumbnailUrl: persistedThumb.slice(0, 1500),
    screenshots: persistedScreenshots.map((s) => s.slice(0, 1500)).filter(Boolean),
    videoUrl: (project.videoUrl || '').trim().slice(0, 1500),
    liveUrl: (project.liveUrl || '').trim().slice(0, 1500),
    clientIndustry: (project.clientIndustry || '').trim().slice(0, 140),
    isDemo: Boolean(project.isDemo),
    featured: Boolean(project.featured),
    published: Boolean(project.published),
    overview: (project.overview || '').trim().slice(0, 3000),
    challenge: (project.challenge || '').trim().slice(0, 3000),
    solution: (project.solution || '').trim().slice(0, 3000),
    outcome: (project.outcome || '').trim().slice(0, 3000),
    tools: (project.tools || []).slice(0, 15),
    displayOrder: Number(project.displayOrder) || 1,
    updatedAt: serverTimestamp(),
  };

  try {
    const projectRef = doc(db, 'projects', projectId);
    const existingSnap = isNew ? null : await getDoc(projectRef);
    if (isNew || !existingSnap?.exists()) {
      await setDoc(projectRef, {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
      await logAdminActivity(
        isNew ? 'Created project' : 'Saved project to Firestore',
        cleanPayload.title,
        actorEmail
      );
    } else {
      await updateDoc(projectRef, cleanPayload);
      await logAdminActivity('Updated project', cleanPayload.title, actorEmail);
    }
    return projectId;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteProject(projectId: string, title: string, actorEmail: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
    await logAdminActivity('Deleted project', title, actorEmail);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchInquiries(): Promise<ClientInquiry[]> {
  const path = 'inquiries';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      } as ClientInquiry;
    });
    return items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateInquiry(
  inquiryId: string,
  updates: { status: InquiryStatus; notes: string },
  clientName: string,
  actorEmail: string
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status: updates.status,
      notes: updates.notes.slice(0, 4000),
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity(`Updated inquiry (${updates.status})`, clientName, actorEmail);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteInquiry(inquiryId: string, clientName: string, actorEmail: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
    await logAdminActivity('Deleted inquiry', clientName, actorEmail);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchMedia(): Promise<MediaItem[]> {
  const path = 'media';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        createdAt: toIsoString(data.createdAt),
      } as MediaItem;
    });
    return items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminCreateMedia(
  item: { title: string; category: MediaCategory; url: string; mimeType: string; sizeBytes: number },
  actorEmail: string
): Promise<string> {
  const id = makeSafeId('media');
  const path = `media/${id}`;
  try {
    const persistedUrl = await persistImageAssetIfDataUrl(item.url.trim());
    await setDoc(doc(db, 'media', id), {
      title: item.title.trim().slice(0, 140),
      category: item.category,
      url: persistedUrl.slice(0, 1500),
      mimeType: item.mimeType.slice(0, 100),
      sizeBytes: Number(item.sizeBytes) || 0,
      createdAt: serverTimestamp(),
    });
    await logAdminActivity('Added media asset', item.title, actorEmail);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminDeleteMedia(mediaId: string, title: string, actorEmail: string): Promise<void> {
  const path = `media/${mediaId}`;
  try {
    await deleteDoc(doc(db, 'media', mediaId));
    await logAdminActivity('Deleted media asset', title, actorEmail);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchTestimonials(): Promise<TestimonialItem[]> {
  const path = 'testimonials';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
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
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveTestimonial(
  testimonial: Omit<TestimonialItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  actorEmail: string
): Promise<string> {
  const isNew = !testimonial.id;
  const id = (testimonial.id || makeSafeId('test')).replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `testimonials/${id}`;
  const cleanPayload = {
    clientName: testimonial.clientName.trim().slice(0, 120),
    role: testimonial.role.trim().slice(0, 120),
    company: testimonial.company.trim().slice(0, 120),
    quote: testimonial.quote.trim().slice(0, 1200),
    projectType: (testimonial.projectType || '').trim().slice(0, 100),
    isPlaceholder: Boolean(testimonial.isPlaceholder),
    published: Boolean(testimonial.published),
    displayOrder: Number(testimonial.displayOrder) || 1,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'testimonials', id), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
      await logAdminActivity('Added testimonial', cleanPayload.clientName, actorEmail);
    } else {
      await updateDoc(doc(db, 'testimonials', id), cleanPayload);
      await logAdminActivity('Updated testimonial', cleanPayload.clientName, actorEmail);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteTestimonial(id: string, name: string, actorEmail: string): Promise<void> {
  const path = `testimonials/${id}`;
  try {
    await deleteDoc(doc(db, 'testimonials', id));
    await logAdminActivity('Deleted testimonial', name, actorEmail);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSaveSiteSettings(
  settings: WebsiteSettings,
  actorEmail: string
): Promise<void> {
  const path = 'site_settings/main';
  try {
    const cleanStats = settings.stats.slice(0, 6).map((s) => ({
      label: String(s.label || '').slice(0, 80),
      value: String(s.value || '').slice(0, 40),
      context: String(s.context || '').slice(0, 160),
    }));
    const cleanServices = settings.services.slice(0, 10).map((s) => ({
      id: String(s.id || '').slice(0, 60),
      slug: String(s.slug || '').slice(0, 60),
      title: s.title,
      shortDesc: String(s.shortDesc || '').slice(0, 400),
      fullDesc: String(s.fullDesc || '').slice(0, 800),
      problemsSolved: String(s.problemsSolved || '').slice(0, 600),
      deliverables: (s.deliverables || []).slice(0, 8),
      benefits: (s.benefits || []).slice(0, 8),
    }));

    const persistedPortraitUrl = await persistImageAssetIfDataUrl(
      settings.founderPortraitUrl.trim()
    );

    await setDoc(doc(db, 'site_settings', 'main'), {
      heroLabel: settings.heroLabel.trim().slice(0, 120),
      heroHeadline: settings.heroHeadline.trim().slice(0, 240),
      heroSubheadline: settings.heroSubheadline.trim().slice(0, 600),
      availabilityText: settings.availabilityText.trim().slice(0, 160),
      introHeadline: settings.introHeadline.trim().slice(0, 200),
      introBody: settings.introBody.trim().slice(0, 1200),
      aboutHeadline: settings.aboutHeadline.trim().slice(0, 200),
      aboutBio: settings.aboutBio.trim().slice(0, 2500),
      aboutPhilosophy: settings.aboutPhilosophy.trim().slice(0, 2000),
      aboutApproach: settings.aboutApproach.trim().slice(0, 2000),
      founderPortraitUrl: persistedPortraitUrl.slice(0, 1500),
      toolsAndTech: settings.toolsAndTech.slice(0, 24),
      stats: cleanStats,
      services: cleanServices,
      contactEmail: settings.contactEmail.trim().slice(0, 160),
      primaryPhone: settings.primaryPhone.trim().slice(0, 40),
      altPhone: settings.altPhone.trim().slice(0, 40),
      whatsappNumber: settings.whatsappNumber.trim().slice(0, 40),
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity('Updated website content & settings', 'Main Site Config', actorEmail);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminFetchActivities(): Promise<AdminActivity[]> {
  const path = 'activities';
  try {
    const snap = await getDocs(query(collection(db, path), limit(40)));
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        createdAt: toIsoString(data.createdAt),
      } as AdminActivity;
    });
    return items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSeedInitialDatabase(actorEmail: string): Promise<void> {
  const existingSettings = await getDoc(doc(db, 'site_settings', 'main'));
  if (!existingSettings.exists()) {
    await adminSaveSiteSettings(DEFAULT_SITE_SETTINGS, actorEmail);
  }

  const existingProjects = await getDocs(query(collection(db, 'projects'), limit(1)));
  if (existingProjects.empty) {
    for (const proj of DEFAULT_PROJECTS) {
      await setDoc(doc(db, 'projects', proj.id), {
        title: proj.title,
        slug: proj.slug,
        category: proj.category,
        shortDescription: proj.shortDescription,
        thumbnailUrl: proj.thumbnailUrl,
        screenshots: proj.screenshots,
        videoUrl: proj.videoUrl,
        liveUrl: proj.liveUrl,
        clientIndustry: proj.clientIndustry,
        isDemo: proj.isDemo,
        featured: proj.featured,
        published: proj.published,
        overview: proj.overview,
        challenge: proj.challenge,
        solution: proj.solution,
        outcome: proj.outcome,
        tools: proj.tools,
        displayOrder: proj.displayOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  const existingTestimonials = await getDocs(query(collection(db, 'testimonials'), limit(1)));
  if (existingTestimonials.empty) {
    for (const t of DEFAULT_TESTIMONIALS) {
      await setDoc(doc(db, 'testimonials', t.id), {
        clientName: t.clientName,
        role: t.role,
        company: t.company,
        quote: t.quote,
        projectType: t.projectType,
        isPlaceholder: t.isPlaceholder,
        published: t.published,
        displayOrder: t.displayOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  await logAdminActivity('Initialized default portfolio content', 'Firestore Database', actorEmail);
}

// ---------------------------------------------------------------------------
// File Upload, Auth & AI Assistant API Helpers (Safe JSON Handling)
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
          return 'Permission denied by Cloud Firestore security rules. Verify your input length and admin Google connection.';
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
    if (res.status === 404 || res.status === 405 || rawText.toLowerCase().includes('could not be found') || rawText.trim().startsWith('<')) {
      throw new BackendUnavailableError(
        'This server endpoint is not active on this static host. Run the full-stack Node server to enable server uploads and AI chat.'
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

function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) {
    return ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type.toLowerCase());
  }
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp') ||
    lower.endsWith('.gif')
  );
}

async function compressImageToDataUrl(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
}> {
  const MAX_DATA_URL_LEN = 660000;

  // Keep small animated GIFs intact if they already fit Firestore limits
  if (file.type.toLowerCase() === 'image/gif' && file.size <= 460000) {
    const rawGif = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read GIF image.'));
      reader.readAsDataURL(file);
    });
    if (/^data:image\/gif;base64,[A-Za-z0-9+/=]+$/.test(rawGif) && rawGif.length <= MAX_DATA_URL_LEN) {
      return { dataUrl: rawGif, mimeType: 'image/gif', sizeBytes: file.size };
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      el.src = objectUrl;
    });

    const maxWidths = [1400, 1080, 820];
    const mimeCandidates: { mime: string; qualities: number[] }[] = [
      { mime: 'image/webp', qualities: [0.84, 0.72, 0.58] },
      { mime: 'image/jpeg', qualities: [0.82, 0.68, 0.55] },
    ];

    for (const maxWidth of maxWidths) {
      const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Image processing context unavailable in this browser.');
      }
      ctx.drawImage(img, 0, 0, width, height);

      for (const candidate of mimeCandidates) {
        for (const quality of candidate.qualities) {
          const encoded = canvas.toDataURL(candidate.mime, quality);
          const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(encoded);
          if (match && encoded.length <= MAX_DATA_URL_LEN) {
            return {
              dataUrl: encoded,
              mimeType: match[1],
              sizeBytes: Math.round((match[2].length * 3) / 4),
            };
          }
        }
      }
    }

    throw new Error('Image is still too large after optimization. Please choose a smaller screenshot (under 4 MB).');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadImageAssetToFirestore(dataUrl: string): Promise<string> {
  const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Unsupported image data format.');
  }
  if (dataUrl.length > 700000) {
    throw new Error('Optimized image exceeds Firestore asset limit (700 KB).');
  }

  const assetId = makeSafeId('asset');
  const path = `media_assets/${assetId}`;
  try {
    await setDoc(doc(db, 'media_assets', assetId), {
      mimeType: match[1],
      dataUrl: dataUrl.trim(),
      sizeBytes: dataUrl.length,
      createdAt: serverTimestamp(),
    });
    return `/api/media-asset/${assetId}`;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistImageAssetIfDataUrl(rawUrl: string): Promise<string> {
  if (!rawUrl || !rawUrl.startsWith('data:image/')) {
    return rawUrl;
  }
  return uploadImageAssetToFirestore(rawUrl);
}

export async function uploadPortfolioImage(
  file: File,
  canPersistToFirestore: boolean
): Promise<{
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storedInCloud?: boolean;
}> {
  const clientError = validateUploadFileClient(file);
  if (clientError) {
    throw new Error(clientError);
  }

  try {
    return await uploadFileToServer(file);
  } catch (err) {
    if (!(err instanceof BackendUnavailableError)) {
      throw err;
    }

    if (!isImageFile(file)) {
      throw new Error(
        'Direct video or document upload requires the full-stack server. For serverless hosting (Vercel), paste a hosted MP4/PDF URL.'
      );
    }

    const optimized = await compressImageToDataUrl(file);
    if (canPersistToFirestore) {
      const cloudProxyUrl = await uploadImageAssetToFirestore(optimized.dataUrl);
      return {
        url: cloudProxyUrl,
        filename: file.name,
        mimeType: optimized.mimeType,
        sizeBytes: optimized.sizeBytes,
        storedInCloud: true,
      };
    }

    return {
      url: optimized.dataUrl,
      filename: file.name,
      mimeType: optimized.mimeType,
      sizeBytes: optimized.sizeBytes,
      storedInCloud: false,
    };
  }
}

export async function loginCmsWithPassword(password: string): Promise<{
  token: string;
  expiresAt: number;
  envManaged: boolean;
}> {
  let res: Response;
  try {
    res = await fetch('/api/admin/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ password }),
    });
  } catch {
    throw new Error('Cannot reach authentication server. Please verify the app server is running.');
  }
  return safeParseJson<{
    token: string;
    expiresAt: number;
    envManaged: boolean;
    error?: string;
  }>(res, 'Unable to unlock CMS.');
}

export async function changeCmsPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; token: string; expiresAt: number; ephemeral?: boolean }> {
  let res: Response;
  try {
    res = await fetch('/api/admin/change-password', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  } catch {
    throw new Error('Cannot reach authentication server right now.');
  }
  return safeParseJson<{
    ok: boolean;
    token: string;
    expiresAt: number;
    ephemeral?: boolean;
    error?: string;
    code?: string;
  }>(res, 'Unable to update CMS password.');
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

// ---------------------------------------------------------------------------
// Password-Authenticated CMS Server Persistence & Browser Cache
// ---------------------------------------------------------------------------
export interface PublicCmsResponse {
  hasProjects: boolean;
  projects: ProjectItem[];
  hasSettings: boolean;
  siteSettings: WebsiteSettings | null;
  hasTestimonials: boolean;
  testimonials: TestimonialItem[];
  updatedAt: string | null;
}

export interface CmsWorkspaceResponse {
  hasProjects: boolean;
  projects: ProjectItem[];
  siteSettings: WebsiteSettings | null;
  hasTestimonials: boolean;
  testimonials: TestimonialItem[];
  media: MediaItem[];
  inquiries: ClientInquiry[];
  storagePersistent: boolean;
}

export async function fetchPublicCmsState(): Promise<PublicCmsResponse | null> {
  try {
    const res = await fetch('/api/cms/public');
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as PublicCmsResponse;
  } catch {
    return null;
  }
}

export async function verifyCmsSessionToken(token: string): Promise<{
  authenticated: boolean;
  storagePersistent?: boolean;
}> {
  try {
    const res = await fetch('/api/admin/session', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { authenticated: false };
    return (await res.json()) as { authenticated: boolean; storagePersistent?: boolean };
  } catch {
    return { authenticated: false };
  }
}

export async function cmsFetchWorkspace(token: string): Promise<CmsWorkspaceResponse> {
  const res = await fetch('/api/cms/workspace', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return safeParseJson<CmsWorkspaceResponse & { error?: string }>(
    res,
    'Unable to load CMS workspace.'
  );
}

export async function cmsSaveProject(
  token: string,
  project: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  seedProjects?: ProjectItem[]
): Promise<{ ok: boolean; project: ProjectItem; ephemeral?: boolean }> {
  const res = await fetch('/api/cms/projects', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ project, seedProjects }),
  });
  return safeParseJson<{ ok: boolean; project: ProjectItem; ephemeral?: boolean; error?: string }>(
    res,
    'Failed to save project.'
  );
}

export async function cmsSyncProjects(
  token: string,
  projects: ProjectItem[]
): Promise<{ ok: boolean; count: number; ephemeral?: boolean }> {
  const res = await fetch('/api/cms/projects/sync', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ projects }),
  });
  return safeParseJson<{ ok: boolean; count: number; ephemeral?: boolean; error?: string }>(
    res,
    'Failed to sync portfolio projects.'
  );
}

export async function cmsDeleteProject(
  token: string,
  projectId: string
): Promise<{ ok: boolean; ephemeral?: boolean }> {
  const res = await fetch(`/api/cms/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
  });
  return safeParseJson<{ ok: boolean; ephemeral?: boolean; error?: string }>(
    res,
    'Failed to delete project.'
  );
}

export async function cmsCreateMedia(
  token: string,
  item: { title: string; category: MediaCategory; url: string; mimeType: string; sizeBytes: number }
): Promise<{ ok: boolean; media: MediaItem; ephemeral?: boolean }> {
  const res = await fetch('/api/cms/media', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(item),
  });
  return safeParseJson<{ ok: boolean; media: MediaItem; ephemeral?: boolean; error?: string }>(
    res,
    'Failed to save media item.'
  );
}

export async function cmsDeleteMedia(
  token: string,
  mediaId: string
): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/cms/media/${encodeURIComponent(mediaId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
  });
  return safeParseJson<{ ok: boolean; error?: string }>(res, 'Failed to delete media.');
}

export async function cmsSaveSiteSettings(
  token: string,
  settings: WebsiteSettings
): Promise<{ ok: boolean; siteSettings: WebsiteSettings; ephemeral?: boolean }> {
  const res = await fetch('/api/cms/settings', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settings),
  });
  return safeParseJson<{
    ok: boolean;
    siteSettings: WebsiteSettings;
    ephemeral?: boolean;
    error?: string;
  }>(res, 'Failed to save website settings.');
}

export async function cmsSaveTestimonial(
  token: string,
  testimonial: Omit<TestimonialItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  seedTestimonials?: TestimonialItem[]
): Promise<{ ok: boolean; testimonial: TestimonialItem; ephemeral?: boolean }> {
  const res = await fetch('/api/cms/testimonials', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ testimonial, seedTestimonials }),
  });
  return safeParseJson<{
    ok: boolean;
    testimonial: TestimonialItem;
    ephemeral?: boolean;
    error?: string;
  }>(res, 'Failed to save testimonial.');
}

export async function cmsDeleteTestimonial(
  token: string,
  testimonialId: string
): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/cms/testimonials/${encodeURIComponent(testimonialId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
  });
  return safeParseJson<{ ok: boolean; error?: string }>(res, 'Failed to delete testimonial.');
}

export async function cmsUpdateInquiry(
  token: string,
  inquiryId: string,
  updates: { status: InquiryStatus; notes: string }
): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/cms/inquiries/${encodeURIComponent(inquiryId)}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });
  return safeParseJson<{ ok: boolean; error?: string }>(res, 'Failed to update inquiry.');
}

export async function cmsDeleteInquiry(
  token: string,
  inquiryId: string
): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/cms/inquiries/${encodeURIComponent(inquiryId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      Authorization: `Bearer ${token}`,
    },
  });
  return safeParseJson<{ ok: boolean; error?: string }>(res, 'Failed to delete inquiry.');
}

const LOCAL_CMS_CACHE_KEY = 'solmonix_cms_cache_v1';

export interface LocalCmsCache {
  projects?: ProjectItem[];
  siteSettings?: WebsiteSettings;
  testimonials?: TestimonialItem[];
  media?: MediaItem[];
}

export function readLocalCmsCache(): LocalCmsCache {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_CMS_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as LocalCmsCache;
  } catch {
    return {};
  }
}

export function writeLocalCmsCache(partial: Partial<LocalCmsCache>): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = readLocalCmsCache();
    window.localStorage.setItem(
      LOCAL_CMS_CACHE_KEY,
      JSON.stringify({ ...existing, ...partial })
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}
