import React, { useCallback, useEffect, useState } from 'react';
import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  Paperclip,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  DEFAULT_SITE_SETTINGS,
  OFFICIAL_LOGO_URL,
  SERVICE_CATEGORIES,
} from '../data/defaults';
import { useApp } from '../context/AppContext';
import {
  adminCreateMedia,
  adminDeleteInquiry,
  adminDeleteMedia,
  adminDeleteProject,
  adminDeleteTestimonial,
  adminFetchAllProjects,
  adminFetchInquiries,
  adminFetchMedia,
  adminFetchTestimonials,
  adminSaveProject,
  adminSaveSiteSettings,
  adminSaveTestimonial,
  adminSeedInitialDatabase,
  adminUpdateInquiry,
  BackendUnavailableError,
  changeCmsPassword,
  cmsCreateMedia,
  cmsDeleteInquiry,
  cmsDeleteMedia,
  cmsDeleteTestimonial,
  cmsFetchWorkspace,
  cmsSaveProject,
  cmsSaveSiteSettings,
  cmsSaveTestimonial,
  cmsSyncProjects,
  cmsUpdateInquiry,
  extractReadableError,
  loginCmsWithPassword,
  readLocalCmsCache,
  uploadPortfolioImage,
  writeLocalCmsCache,
} from '../services/firestoreService';
import {
  ClientInquiry,
  InquiryStatus,
  MediaCategory,
  MediaItem,
  ProjectItem,
  ServiceCategory,
  TestimonialItem,
  WebsiteSettings,
} from '../types/solmonix';
import { SafeImage } from '../components/SafeImage';

type AdminTab =
  | 'inquiries'
  | 'portfolio'
  | 'add-project'
  | 'media'
  | 'content'
  | 'password';

type ContentSubTab = 'home' | 'about' | 'services' | 'testimonials' | 'contact';

const INQUIRY_STATUSES: InquiryStatus[] = [
  'New',
  'Contacted',
  'In Progress',
  'Completed',
  'Archived',
];

const MEDIA_CATEGORIES: MediaCategory[] = [
  'Website Screenshots',
  'Graphic Designs',
  'Logos',
  'Videos',
  'Project Mockups',
  'Other',
];

const EMPTY_PROJECT_FORM: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
} = {
  title: '',
  slug: '',
  category: 'Website Development',
  shortDescription: '',
  thumbnailUrl: '',
  screenshots: [],
  videoUrl: '',
  liveUrl: '',
  clientIndustry: '',
  isDemo: false,
  featured: true,
  published: true,
  overview: '',
  challenge: '',
  solution: '',
  outcome: '',
  tools: ['React', 'TypeScript', 'Tailwind CSS'],
  displayOrder: 1,
};

export const AdminDashboardPage: React.FC = () => {
  const {
    authUser,
    authReady,
    isAdmin,
    cmsToken,
    setCmsSession,
    lockCms,
    navigate,
    siteSettings,
    setSiteSettings,
    projects: publicProjects,
    setProjects: setPublicProjects,
    testimonials: publicTestimonials,
    setTestimonials: setPublicTestimonials,
    refreshPublicData,
  } = useApp();

  // CMS Password Gate State
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<AdminTab>('portfolio');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('home');

  // Workspace Data State
  const [projectsList, setProjectsList] = useState<ProjectItem[]>(publicProjects);
  const [hasCloudProjects, setHasCloudProjects] = useState<boolean>(true);
  const [inquiriesList, setInquiriesList] = useState<ClientInquiry[]>([]);
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [testimonialsList, setTestimonialsList] =
    useState<TestimonialItem[]>(publicTestimonials);
  const [settingsDraft, setSettingsDraft] = useState<WebsiteSettings>(
    DEFAULT_SITE_SETTINGS
  );

  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [storagePersistent, setStoragePersistent] = useState<boolean>(true);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [authError, setAuthError] = useState('');
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Add / Edit Project Form State
  const [projectForm, setProjectForm] = useState<
    Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  >({ ...EMPTY_PROJECT_FORM });
  const [toolsInput, setToolsInput] = useState('React, TypeScript, Tailwind CSS');
  const [screenshotsInput, setScreenshotsInput] = useState('');
  const [uploadingProjectImage, setUploadingProjectImage] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showManualImageUrl, setShowManualImageUrl] = useState(false);
  const [savingProject, setSavingProject] = useState(false);

  // Inquiry Viewer State
  const [inquiryFilter, setInquiryFilter] = useState<'All' | InquiryStatus>('All');
  const [selectedInquiry, setSelectedInquiry] = useState<ClientInquiry | null>(null);
  const [inquiryStatusDraft, setInquiryStatusDraft] = useState<InquiryStatus>('New');
  const [inquiryNotesDraft, setInquiryNotesDraft] = useState('');
  const [savingInquiry, setSavingInquiry] = useState(false);

  // Media Library State
  const [mediaFilter, setMediaFilter] = useState<'All' | MediaCategory>('All');
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaCategory, setMediaCategory] =
    useState<MediaCategory>('Website Screenshots');
  const [mediaUploading, setMediaUploading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState('');

  // Testimonial Editor State
  const [editingTestimonial, setEditingTestimonial] = useState<
    (Omit<TestimonialItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) | null
  >(null);

  // Website Settings State
  const [savingSettings, setSavingSettings] = useState(false);

  // Change Password Form State
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);

  const isInIframe =
    typeof window !== 'undefined' && window.self !== window.top;
  const actorEmail = authUser?.email || 'solmonix.tech@gmail.com';

  function formatFirebaseAuthError(err: unknown): string {
    const code = (err as { code?: string })?.code || '';
    const rawMsg = err instanceof Error ? err.message : String(err);

    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/web-storage-unsupported' ||
      code === 'auth/internal-error'
    ) {
      if (isInIframe) {
        return 'Popup was blocked inside the embedded preview frame. Use "Open CMS in New Tab" to connect your Google Account cleanly.';
      }
      return 'Google sign-in popup was blocked or closed. Allow popups or try Redirect Sign-In.';
    }
    if (code === 'auth/unauthorized-domain') {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Domain "${host}" is not authorized in Firebase Authentication. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Google Sign-In is not enabled in Firebase Authentication.';
    }
    return rawMsg || 'Google sign-in failed. Please try again.';
  }

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code;
      if (code) {
        setAuthError(formatFirebaseAuthError(err));
      }
    });
  }, []);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    if (!cmsToken && !isAdmin) {
      setProjectsList(publicProjects);
      setTestimonialsList(publicTestimonials);
    }
  }, [cmsToken, isAdmin, publicProjects, publicTestimonials]);

  const loadAdminWorkspace = useCallback(async () => {
    if (!cmsToken) return;
    setLoadingAdminData(true);
    try {
      const localCache = readLocalCmsCache();
      const wsPromise = cmsFetchWorkspace(cmsToken).catch(() => null);

      const [ws, firestoreResults] = await Promise.all([
        wsPromise,
        isAdmin
          ? Promise.allSettled([
              adminFetchAllProjects(),
              adminFetchInquiries(),
              adminFetchMedia(),
              adminFetchTestimonials(),
            ])
          : Promise.resolve(null),
      ]);

      if (ws) {
        setStoragePersistent(ws.storagePersistent);
      }

      const fsProjs =
        firestoreResults?.[0]?.status === 'fulfilled' ? firestoreResults[0].value : [];
      const fsInqs =
        firestoreResults?.[1]?.status === 'fulfilled' ? firestoreResults[1].value : [];
      const fsMeds =
        firestoreResults?.[2]?.status === 'fulfilled' ? firestoreResults[2].value : [];
      const fsTests =
        firestoreResults?.[3]?.status === 'fulfilled' ? firestoreResults[3].value : [];

      setHasCloudProjects(fsProjs.length > 0);

      const resolvedProjects =
        isAdmin && fsProjs.length > 0
          ? fsProjs
          : ws?.hasProjects
            ? ws.projects
            : localCache.projects && localCache.projects.length > 0
              ? localCache.projects
              : publicProjects;

      const inquiryMap = new Map<string, ClientInquiry>();
      for (const item of ws?.inquiries || []) {
        if (item?.id) inquiryMap.set(item.id, item);
      }
      for (const item of fsInqs) {
        if (item?.id) inquiryMap.set(item.id, item);
      }
      const mergedInquiries = Array.from(inquiryMap.values()).sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      );

      const mediaMap = new Map<string, MediaItem>();
      for (const item of localCache.media || []) {
        if (item?.id) mediaMap.set(item.id, item);
      }
      for (const item of ws?.media || []) {
        if (item?.id) mediaMap.set(item.id, item);
      }
      for (const item of fsMeds) {
        if (item?.id) mediaMap.set(item.id, item);
      }
      const mergedMedia = Array.from(mediaMap.values()).sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      );

      const resolvedTestimonials =
        isAdmin && fsTests.length > 0
          ? fsTests
          : ws?.hasTestimonials
            ? ws.testimonials
            : localCache.testimonials && localCache.testimonials.length > 0
              ? localCache.testimonials
              : publicTestimonials;

      setProjectsList(resolvedProjects);
      setInquiriesList(mergedInquiries);
      setMediaList(mergedMedia);
      setTestimonialsList(resolvedTestimonials);

      if (ws?.siteSettings) {
        setSettingsDraft({ ...DEFAULT_SITE_SETTINGS, ...ws.siteSettings });
      } else if (localCache.siteSettings) {
        setSettingsDraft({ ...DEFAULT_SITE_SETTINGS, ...localCache.siteSettings });
      }
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to load CMS workspace records.'),
      });
    } finally {
      setLoadingAdminData(false);
    }
  }, [cmsToken, isAdmin, publicProjects, publicTestimonials]);

  useEffect(() => {
    if (cmsToken) {
      loadAdminWorkspace();
    }
  }, [cmsToken, isAdmin, authReady, loadAdminWorkspace]);

  // Password Gate Submit
  const handleUnlockCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (unlocking) return;
    setLoginError('');
    setUnlocking(true);
    try {
      const res = await loginCmsWithPassword(loginPassword);
      setCmsSession(res.token, res.envManaged);
      setLoginPassword('');
    } catch (err) {
      setLoginError(
        extractReadableError(err, 'Unable to unlock CMS.')
      );
    } finally {
      setUnlocking(false);
    }
  };

  // Google Firestore Connect
  const handleConnectGoogle = async () => {
    if (signingInGoogle) return;
    setAuthError('');
    setSigningInGoogle(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (!isInIframe && code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return;
        } catch (redirectErr) {
          setAuthError(formatFirebaseAuthError(redirectErr));
        }
      } else {
        setAuthError(formatFirebaseAuthError(err));
      }
    } finally {
      setSigningInGoogle(false);
    }
  };

  const handleSwitchGoogleAccount = async () => {
    setAuthError('');
    try {
      await signOut(auth);
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    }
  };

  const handleDisconnectGoogle = async () => {
    await signOut(auth);
    setAuthError('');
  };

  const handleSeedDatabase = async () => {
    if (!isAdmin) return;
    setSeeding(true);
    setBannerMessage(null);
    try {
      await adminSeedInitialDatabase(actorEmail);
      await Promise.all([loadAdminWorkspace(), refreshPublicData()]);
      setBannerMessage({
        type: 'success',
        text: 'Default portfolio projects, testimonials, and website settings synced to Cloud Firestore.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Initialization failed.'),
      });
    } finally {
      setSeeding(false);
    }
  };

  // Project Form Helpers
  const openNewProjectForm = () => {
    setProjectForm({
      ...EMPTY_PROJECT_FORM,
      displayOrder: projectsList.length + 1,
    });
    setToolsInput('React, TypeScript, Tailwind CSS');
    setScreenshotsInput('');
    setShowManualImageUrl(false);
    setActiveTab('add-project');
  };

  const openEditProjectForm = (proj: ProjectItem) => {
    setProjectForm({ ...proj });
    setToolsInput((proj.tools || []).join(', '));
    setScreenshotsInput((proj.screenshots || []).join('\n'));
    setShowManualImageUrl(false);
    setActiveTab('add-project');
  };

  const uploadProjectFile = async (
    file: File,
    target: 'thumbnail' | 'screenshot' | 'video'
  ) => {
    setUploadingProjectImage(true);
    setBannerMessage(null);
    try {
      const uploaded = await uploadPortfolioImage(file, isAdmin);
      if (target === 'thumbnail') {
        setProjectForm((prev) => ({ ...prev, thumbnailUrl: uploaded.url }));
      } else if (target === 'video') {
        setProjectForm((prev) => ({ ...prev, videoUrl: uploaded.url }));
      } else {
        setScreenshotsInput((prev) =>
          prev ? `${prev}\n${uploaded.url}` : uploaded.url
        );
      }
      setBannerMessage({
        type: 'success',
        text:
          uploaded.storedInCloud === false
            ? `Prepared optimized "${uploaded.filename}" ready for portfolio publishing.`
            : `Uploaded ${uploaded.filename} successfully.`,
      });
    } catch (err) {
      if (err instanceof BackendUnavailableError && target === 'thumbnail') {
        setShowManualImageUrl(true);
      }
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'File upload failed.'),
      });
    } finally {
      setUploadingProjectImage(false);
    }
  };

  const handleDropProjectImage = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await uploadProjectFile(file, 'thumbnail');
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = projectForm.title.trim();
    const cleanShortDesc = projectForm.shortDescription.trim();
    const cleanThumb = projectForm.thumbnailUrl.trim();
    let normalizedLiveUrl = projectForm.liveUrl.trim();

    if (cleanTitle.length < 2) {
      setBannerMessage({
        type: 'error',
        text: 'Project title must be at least 2 characters.',
      });
      return;
    }
    if (!cleanThumb) {
      setBannerMessage({
        type: 'error',
        text: 'Please upload a website screenshot or preview image before publishing.',
      });
      return;
    }
    if (/^(javascript|vbscript):/i.test(cleanThumb)) {
      setBannerMessage({
        type: 'error',
        text: 'Invalid preview image URL.',
      });
      return;
    }
    if (!cleanThumb.startsWith('data:image/') && cleanThumb.length > 1500) {
      setBannerMessage({
        type: 'error',
        text: 'Image URL is too long (maximum 1500 characters). Please upload the image file instead.',
      });
      return;
    }
    if (cleanShortDesc.length < 10) {
      setBannerMessage({
        type: 'error',
        text: 'Tagline / Key Highlight must be at least 10 characters.',
      });
      return;
    }
    if (normalizedLiveUrl) {
      if (/^(javascript|data|vbscript):/i.test(normalizedLiveUrl)) {
        setBannerMessage({
          type: 'error',
          text: 'Please provide a valid https:// or http:// live project URL.',
        });
        return;
      }
      if (!/^https?:\/\//i.test(normalizedLiveUrl)) {
        normalizedLiveUrl = `https://${normalizedLiveUrl}`;
      }
    }

    setSavingProject(true);
    setBannerMessage(null);

    try {
      const computedSlug =
        projectForm.slug.trim() ||
        cleanTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      const safeSlug =
        computedSlug.length >= 2 ? computedSlug : `project-${Date.now()}`;
      const parsedTools = toolsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const parsedScreenshots = screenshotsInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const finalScreenshots =
        parsedScreenshots.length > 0 ? parsedScreenshots : [cleanThumb];

      const payload: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'> & {
        id?: string;
      } = {
        ...projectForm,
        title: cleanTitle,
        shortDescription: cleanShortDesc,
        thumbnailUrl: cleanThumb,
        liveUrl: normalizedLiveUrl,
        slug: safeSlug,
        tools: parsedTools,
        screenshots: finalScreenshots,
        overview: projectForm.overview.trim() || cleanShortDesc,
      };

      const projectId = (payload.id || `proj_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');
      const fullRecord: ProjectItem = {
        ...payload,
        id: projectId,
        createdAt:
          projectsList.find((p) => p.id === projectId)?.createdAt ||
          new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const nextProjects = projectsList.some((p) => p.id === projectId)
        ? projectsList.map((p) => (p.id === projectId ? fullRecord : p))
        : [fullRecord, ...projectsList];

      setProjectsList(nextProjects);
      setPublicProjects(nextProjects.filter((p) => p.published));
      writeLocalCmsCache({ projects: nextProjects });

      if (cmsToken) {
        await cmsSaveProject(cmsToken, fullRecord, projectsList);
      }

      if (isAdmin) {
        await adminSaveProject({ ...payload, id: projectId }, actorEmail);
        await refreshPublicData();
      }

      setBannerMessage({
        type: 'success',
        text: isAdmin
          ? `"${payload.title}" saved to CMS and Cloud Firestore, and published live.`
          : `"${payload.title}" saved and published to your live portfolio.`,
      });

      setProjectForm({ ...EMPTY_PROJECT_FORM, displayOrder: nextProjects.length + 1 });
      setToolsInput('React, TypeScript, Tailwind CSS');
      setScreenshotsInput('');
      setActiveTab('portfolio');
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to save project.'),
      });
    } finally {
      setSavingProject(false);
    }
  };

  const handleToggleProjectPublish = async (proj: ProjectItem) => {
    const nextPublished = !proj.published;
    const updated = { ...proj, published: nextPublished, updatedAt: new Date().toISOString() };
    const nextProjects = projectsList.map((p) => (p.id === proj.id ? updated : p));
    try {
      setProjectsList(nextProjects);
      setPublicProjects(nextProjects.filter((p) => p.published));
      writeLocalCmsCache({ projects: nextProjects });

      if (cmsToken) {
        await cmsSaveProject(cmsToken, updated, projectsList);
      }
      if (isAdmin) {
        await adminSaveProject(updated, actorEmail);
        await refreshPublicData();
      }
      setBannerMessage({
        type: 'success',
        text: `${proj.title} is now ${nextPublished ? 'Published' : 'Unpublished'}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Could not update status.'),
      });
    }
  };

  const handleDeleteProject = async (proj: ProjectItem) => {
    const nextProjects = projectsList.filter((p) => p.id !== proj.id);
    try {
      setProjectsList(nextProjects);
      setPublicProjects(nextProjects.filter((p) => p.published));
      writeLocalCmsCache({ projects: nextProjects });

      if (cmsToken) {
        await cmsSyncProjects(cmsToken, nextProjects);
      }
      if (isAdmin) {
        await adminDeleteProject(proj.id, proj.title, actorEmail);
        await refreshPublicData();
      }
      setBannerMessage({
        type: 'success',
        text: `Removed project "${proj.title}".`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to delete project.'),
      });
    }
  };

  // Inquiry Handlers
  const openInquiryDetail = (inq: ClientInquiry) => {
    setSelectedInquiry(inq);
    setInquiryStatusDraft(inq.status);
    setInquiryNotesDraft(inq.notes || '');
  };

  const handleSaveInquiryUpdate = async () => {
    if (!selectedInquiry || !cmsToken) return;
    setSavingInquiry(true);
    try {
      await cmsUpdateInquiry(cmsToken, selectedInquiry.id, {
        status: inquiryStatusDraft,
        notes: inquiryNotesDraft,
      });

      if (isAdmin) {
        try {
          await adminUpdateInquiry(
            selectedInquiry.id,
            { status: inquiryStatusDraft, notes: inquiryNotesDraft },
            selectedInquiry.fullName,
            actorEmail
          );
        } catch (fsErr) {
          console.warn('Firestore inquiry sync skipped for relay-only item:', fsErr);
        }
      }

      const updated: ClientInquiry = {
        ...selectedInquiry,
        status: inquiryStatusDraft,
        notes: inquiryNotesDraft,
        updatedAt: new Date().toISOString(),
      };
      setInquiriesList((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setSelectedInquiry(updated);
      setBannerMessage({
        type: 'success',
        text: `Updated inquiry for ${selectedInquiry.fullName}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to update inquiry.'),
      });
    } finally {
      setSavingInquiry(false);
    }
  };

  const handleDeleteInquiry = async (inq: ClientInquiry) => {
    if (!cmsToken) return;
    try {
      await cmsDeleteInquiry(cmsToken, inq.id);
      if (isAdmin) {
        try {
          await adminDeleteInquiry(inq.id, inq.fullName, actorEmail);
        } catch (fsErr) {
          console.warn('Firestore inquiry delete skipped for relay-only item:', fsErr);
        }
      }
      setInquiriesList((prev) => prev.filter((i) => i.id !== inq.id));
      if (selectedInquiry?.id === inq.id) setSelectedInquiry(null);
      setBannerMessage({
        type: 'success',
        text: `Deleted inquiry from ${inq.fullName}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to delete inquiry.'),
      });
    }
  };

  // Media Handlers
  const handleMediaFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file || !cmsToken) return;
    setMediaUploading(true);
    setBannerMessage(null);
    try {
      const uploaded = await uploadPortfolioImage(file, isAdmin);
      const assetTitle = mediaTitle.trim() || uploaded.filename;
      const saved = await cmsCreateMedia(cmsToken, {
        title: assetTitle,
        category: mediaCategory,
        url: uploaded.url,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
      });

      const nextMedia = [saved.media, ...mediaList.filter((m) => m.id !== saved.media.id)];
      setMediaList(nextMedia);
      writeLocalCmsCache({ media: nextMedia });

      if (isAdmin) {
        await adminCreateMedia(
          {
            title: assetTitle,
            category: mediaCategory,
            url: uploaded.url,
            mimeType: uploaded.mimeType,
            sizeBytes: uploaded.sizeBytes,
          },
          actorEmail
        );
      }

      setMediaTitle('');
      setBannerMessage({
        type: 'success',
        text: `Uploaded "${uploaded.filename}" to Media Library.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Media upload failed.'),
      });
    } finally {
      setMediaUploading(false);
    }
  };

  const handleDeleteMedia = async (item: MediaItem) => {
    if (!cmsToken) return;
    try {
      const nextMedia = mediaList.filter((m) => m.id !== item.id);
      setMediaList(nextMedia);
      writeLocalCmsCache({ media: nextMedia });
      await cmsDeleteMedia(cmsToken, item.id);
      if (isAdmin) {
        try {
          await adminDeleteMedia(item.id, item.title, actorEmail);
        } catch (fsErr) {
          console.warn('Firestore media delete skipped:', fsErr);
        }
      }
      setBannerMessage({ type: 'success', text: `Removed "${item.title}".` });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to delete media.'),
      });
    }
  };

  // Website Content Handlers
  const handleSaveSiteSettings = async () => {
    if (!cmsToken) return;
    setSavingSettings(true);
    setBannerMessage(null);
    try {
      const savedRes = await cmsSaveSiteSettings(cmsToken, settingsDraft);
      const nextSettings: WebsiteSettings = {
        ...DEFAULT_SITE_SETTINGS,
        ...settingsDraft,
        ...savedRes.siteSettings,
      };
      setSiteSettings(nextSettings);
      setSettingsDraft(nextSettings);
      writeLocalCmsCache({ siteSettings: nextSettings });

      if (isAdmin) {
        await adminSaveSiteSettings(nextSettings, actorEmail);
        await refreshPublicData();
      }

      setBannerMessage({
        type: 'success',
        text: isAdmin
          ? 'Website content & settings saved to CMS and Cloud Firestore.'
          : 'Website content & settings saved and published live.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to save settings.'),
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial || !cmsToken) return;
    if (
      editingTestimonial.clientName.trim().length < 2 ||
      editingTestimonial.role.trim().length < 2 ||
      editingTestimonial.company.trim().length < 1 ||
      editingTestimonial.quote.trim().length < 5
    ) {
      setBannerMessage({
        type: 'error',
        text: 'Please provide client name, role, company, and a quote of at least 5 characters.',
      });
      return;
    }
    try {
      const targetId = (editingTestimonial.id || `test_${Date.now()}`).replace(
        /[^a-zA-Z0-9_-]/g,
        '_'
      );
      const record: TestimonialItem = {
        ...editingTestimonial,
        id: targetId,
      };

      const savedRes = await cmsSaveTestimonial(cmsToken, record, testimonialsList);
      const nextTestimonials = testimonialsList.some((t) => t.id === savedRes.testimonial.id)
        ? testimonialsList.map((t) =>
            t.id === savedRes.testimonial.id ? savedRes.testimonial : t
          )
        : [...testimonialsList, savedRes.testimonial];

      setTestimonialsList(nextTestimonials);
      setPublicTestimonials(nextTestimonials.filter((t) => t.published));
      writeLocalCmsCache({ testimonials: nextTestimonials });

      if (isAdmin) {
        await adminSaveTestimonial(record, actorEmail);
        await refreshPublicData();
      }

      setEditingTestimonial(null);
      setBannerMessage({
        type: 'success',
        text: 'Testimonial saved and published.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to save testimonial.'),
      });
    }
  };

  const handleDeleteTestimonial = async (item: TestimonialItem) => {
    if (!cmsToken) return;
    try {
      const nextTestimonials = testimonialsList.filter((t) => t.id !== item.id);
      setTestimonialsList(nextTestimonials);
      setPublicTestimonials(nextTestimonials.filter((t) => t.published));
      writeLocalCmsCache({ testimonials: nextTestimonials });

      await cmsDeleteTestimonial(cmsToken, item.id);
      if (isAdmin) {
        try {
          await adminDeleteTestimonial(item.id, item.clientName, actorEmail);
          await refreshPublicData();
        } catch (fsErr) {
          console.warn('Firestore testimonial delete skipped:', fsErr);
        }
      }
      setBannerMessage({ type: 'success', text: 'Testimonial removed.' });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to delete testimonial.'),
      });
    }
  };

  const handleExportPortfolioBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      projects: projectsList,
      siteSettings: settingsDraft,
      testimonials: testimonialsList,
      media: mediaList,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solmonix-portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportPortfolioBackup = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file || !cmsToken) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        projects?: ProjectItem[];
        siteSettings?: WebsiteSettings;
        testimonials?: TestimonialItem[];
        media?: MediaItem[];
      };
      if (Array.isArray(parsed.projects)) {
        await cmsSyncProjects(cmsToken, parsed.projects);
        setProjectsList(parsed.projects);
        setPublicProjects(parsed.projects.filter((p) => p.published));
        writeLocalCmsCache({ projects: parsed.projects });
      }
      if (parsed.siteSettings && parsed.siteSettings.heroHeadline) {
        const res = await cmsSaveSiteSettings(cmsToken, parsed.siteSettings);
        const merged = { ...DEFAULT_SITE_SETTINGS, ...res.siteSettings };
        setSettingsDraft(merged);
        setSiteSettings(merged);
        writeLocalCmsCache({ siteSettings: merged });
      }
      setBannerMessage({
        type: 'success',
        text: 'Portfolio backup restored and published live.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Invalid portfolio backup file.'),
      });
    }
  };

  // Change CMS Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmsToken || changingPwd) return;
    setBannerMessage(null);

    if (newPwd.length < 6) {
      setBannerMessage({
        type: 'error',
        text: 'New password must be at least 6 characters.',
      });
      return;
    }
    if (newPwd !== confirmPwd) {
      setBannerMessage({
        type: 'error',
        text: 'New password and confirmation do not match.',
      });
      return;
    }

    setChangingPwd(true);
    try {
      const res = await changeCmsPassword(cmsToken, currentPwd, newPwd);
      setCmsSession(res.token, false);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setBannerMessage({
        type: 'success',
        text: res.ephemeral
          ? 'CMS login password updated cleanly for this browser and active serverless session.'
          : 'CMS login password updated securely.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: extractReadableError(err, 'Failed to update password.'),
      });
    } finally {
      setChangingPwd(false);
    }
  };

  // -------------------------------------------------------------------------
  // PASSWORD LOCK SCREEN (Step 1: Enter Password to Unlock CMS)
  // -------------------------------------------------------------------------
  if (!cmsToken) {
    return (
      <div className="min-h-screen bg-[#071B3B] text-white flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-2xl bg-white text-[#111827] border border-[#E8EDF4] shadow-2xl overflow-hidden">
          <div className="bg-[#071B3B] px-7 py-6 text-white flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-black flex items-center justify-center border border-white/15 shrink-0">
                <img
                  src={OFFICIAL_LOGO_URL}
                  alt="SOLMONIX TECHNOLOGY"
                  className="w-8 h-8 object-contain"
                  referrerPolicy="no-referrer"
                />
              </span>
              <div>
                <h1 className="text-base font-bold tracking-tight">
                  SOLMONIX CMS &amp; Admin Control
                </h1>
                <p className="text-xs text-[#DCEEFF]/75">
                  Password-Protected Studio Workspace
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#E8EDF4]/75 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close CMS"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleUnlockCms} className="p-7 space-y-5">
            <p className="text-sm text-[#111827]/75 leading-relaxed">
              Enter your CMS password to manage portfolio projects, upload
              websites &amp; screenshots, review client inquiries, and update
              site content.
            </p>

            {loginError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {loginError}
              </div>
            )}

            <div>
              <label
                htmlFor="cms-password-input"
                className="block text-xs font-semibold text-[#071B3B] mb-1.5"
              >
                CMS Password
              </label>
              <div className="relative">
                <input
                  id="cms-password-input"
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter CMS password"
                  className="w-full pl-3.5 pr-11 py-3 rounded-xl border border-[#E8EDF4] text-sm text-[#071B3B] focus:outline-none focus:border-[#168BFF]"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#111827]/50 hover:text-[#071B3B]"
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                >
                  {showLoginPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={unlocking}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] disabled:opacity-60 transition-colors"
            >
              <Lock className="w-4 h-4" />
              {unlocking ? 'Unlocking CMS...' : 'Unlock CMS & Admin Control'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full text-center text-xs font-medium text-[#111827]/60 hover:text-[#071B3B] transition-colors"
            >
              Return to Public Website
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredInquiries =
    inquiryFilter === 'All'
      ? inquiriesList
      : inquiriesList.filter((i) => i.status === inquiryFilter);

  const filteredMedia =
    mediaFilter === 'All'
      ? mediaList
      : mediaList.filter((m) => m.category === mediaFilter);

  // -------------------------------------------------------------------------
  // UNLOCKED CMS & ADMIN CONTROL WORKSPACE
  // -------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#E8EDF4]/45 text-[#111827]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="rounded-2xl bg-white border border-[#E8EDF4] shadow-sm overflow-hidden">
          {/* Top Header Bar */}
          <header className="px-6 py-4 border-b border-[#E8EDF4] flex flex-wrap items-center justify-between gap-4 bg-white">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#071B3B] flex items-center justify-center text-[#168BFF] shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-[#071B3B] font-mono tracking-tight">
                  SOLMONIX CMS &amp; Admin Control
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={lockCms}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] transition-colors whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                Lock CMS
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-9 h-9 rounded-xl border border-[#E8EDF4] flex items-center justify-center text-[#111827]/65 hover:text-[#071B3B] hover:bg-[#E8EDF4]/40 transition-colors"
                aria-label="Return to Public Website"
                title="Close & Return to Website"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Horizontal Tab Strip */}
          <nav
            className="px-6 py-3.5 border-b border-[#E8EDF4] bg-white flex flex-wrap items-center gap-2"
            aria-label="CMS Sections"
          >
            {(
              [
                {
                  id: 'inquiries',
                  label: `Client Inquiries (${inquiriesList.length})`,
                  icon: Inbox,
                },
                {
                  id: 'portfolio',
                  label: `Manage Portfolio (${projectsList.length})`,
                  icon: FolderKanban,
                },
                {
                  id: 'add-project',
                  label: projectForm.id ? 'Edit Project' : 'Add New Project',
                  icon: Plus,
                },
                {
                  id: 'media',
                  label: 'Media Library',
                  icon: ImageIcon,
                },
                {
                  id: 'content',
                  label: 'Website Content',
                  icon: FileText,
                },
                {
                  id: 'password',
                  label: 'Change Password',
                  icon: KeyRound,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === 'add-project' && !projectForm.id) {
                      openNewProjectForm();
                    } else {
                      setActiveTab(tab.id);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#168BFF] text-white shadow-sm'
                      : 'text-[#071B3B]/80 hover:bg-[#E8EDF4]/60 hover:text-[#071B3B]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Self-Sufficient Password Workspace Bar + Optional Cloud Sync */}
          <div className="px-6 py-3.5 border-b border-[#E8EDF4] flex flex-wrap items-center justify-between gap-4 bg-[#DCEEFF]/35 text-[#071B3B]">
            <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#168BFF] shrink-0 mt-0.5 sm:mt-0" />
              {isAdmin ? (
                <span>
                  CMS Unlocked &amp; Cloud Synced (
                  <strong className="font-mono">{authUser?.email}</strong>) —
                  all changes persist across server storage &amp; Cloud Firestore.
                </span>
              ) : (
                <span>
                  CMS Unlocked — ready to add projects, upload work, manage
                  client inquiries &amp; edit content.
                  {!storagePersistent && (
                    <span className="text-[#111827]/70">
                      {' '}
                      (Serverless host active — use Export Backup or optional
                      Cloud Sync for permanent multi-device storage.)
                    </span>
                  )}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportPortfolioBackup}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export Backup
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] transition-colors whitespace-nowrap cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Restore Backup
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={handleImportPortfolioBackup}
                />
              </label>
              {isAdmin ? (
                <>
                  {(!hasCloudProjects || projectsList.length === 0) &&
                    !loadingAdminData && (
                      <button
                        type="button"
                        onClick={handleSeedDatabase}
                        disabled={seeding}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#071B3B] text-white text-xs font-semibold hover:bg-[#168BFF] transition-colors whitespace-nowrap"
                      >
                        <Database className="w-3.5 h-3.5" />
                        {seeding ? 'Syncing...' : 'Sync Default Data'}
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={handleDisconnectGoogle}
                    className="px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] transition-colors whitespace-nowrap"
                  >
                    Disconnect Sync
                  </button>
                </>
              ) : authUser ? (
                <button
                  type="button"
                  onClick={handleSwitchGoogleAccount}
                  className="px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] transition-colors whitespace-nowrap"
                >
                  Switch Cloud Sync Email
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  disabled={signingInGoogle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Cloud className="w-3.5 h-3.5 text-[#168BFF]" />
                  {signingInGoogle ? 'Connecting...' : 'Optional: Cloud Sync'}
                </button>
              )}
            </div>
          </div>

          {authError && (
            <div className="mx-6 mt-5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
              <span className="flex-1 min-w-[220px]">
                <strong>Optional Cloud Sync:</strong> {authError} Your Password
                CMS tools remain active without Cloud Sync.
              </span>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {authError.includes('Authorized domains') &&
                  typeof window !== 'undefined' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(window.location.hostname);
                          setCopiedDomain(true);
                          setTimeout(() => setCopiedDomain(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 font-semibold text-amber-950 hover:border-[#168BFF]"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedDomain ? 'Copied Domain' : `Copy ${window.location.hostname}`}
                      </button>
                      <a
                        href="https://console.firebase.google.com/project/gen-lang-client-0239716074/authentication/settings"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#168BFF] hover:underline"
                      >
                        Firebase Settings
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </>
                  )}
                <button
                  type="button"
                  onClick={() => setAuthError('')}
                  className="font-semibold underline text-amber-900"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {bannerMessage && (
            <div
              role="status"
              className={`mx-6 mt-5 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-4 border ${
                bannerMessage.type === 'success'
                  ? 'bg-[#DCEEFF]/55 border-[#168BFF]/30 text-[#071B3B]'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {bannerMessage.text}
              </span>
              <button
                type="button"
                onClick={() => setBannerMessage(null)}
                className="text-xs font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Main Tab Content Area */}
          <div className="p-6 sm:p-8">
            {/* ============================================================== */}
            {/* TAB 1: CLIENT INQUIRIES */}
            {/* ============================================================== */}
            {activeTab === 'inquiries' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#071B3B]">
                      Client Inquiries Log
                    </h2>
                    <p className="text-xs sm:text-sm text-[#111827]/65 mt-0.5">
                      Every Contact form and Project Assistant submission appears
                      here for review, status updates, and direct client
                      follow-up.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadAdminWorkspace}
                    disabled={loadingAdminData}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E8EDF4] bg-[#E8EDF4]/40 text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] disabled:opacity-50 transition-colors"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`}
                    />
                    Refresh
                  </button>
                </div>

                {inquiriesList.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#E8EDF4] p-12 text-center space-y-2.5">
                    <Mail className="w-9 h-9 text-[#111827]/35 mx-auto" />
                    <p className="text-sm font-bold text-[#071B3B]">
                      No inquiries yet.
                    </p>
                    <p className="text-xs text-[#111827]/65">
                      Submissions from the Contact form or Project Assistant will
                      appear here automatically.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-[#E8EDF4]/45 border border-[#E8EDF4] w-fit">
                      {(['All', ...INQUIRY_STATUSES] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setInquiryFilter(status)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            inquiryFilter === status
                              ? 'bg-[#071B3B] text-white'
                              : 'text-[#111827]/70 hover:text-[#071B3B]'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E8EDF4] divide-y divide-[#E8EDF4]">
                        {filteredInquiries.length === 0 ? (
                          <p className="p-8 text-center text-sm text-[#111827]/60">
                            No inquiries match this filter.
                          </p>
                        ) : (
                          filteredInquiries.map((inq) => (
                            <button
                              key={inq.id}
                              type="button"
                              onClick={() => openInquiryDetail(inq)}
                              className={`w-full text-left p-5 transition-colors ${
                                selectedInquiry?.id === inq.id
                                  ? 'bg-[#DCEEFF]/40'
                                  : 'hover:bg-[#E8EDF4]/25'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="text-sm font-bold text-[#071B3B]">
                                  {inq.fullName}
                                </span>
                                <span className="text-xs font-semibold text-[#168BFF]">
                                  {inq.status}
                                </span>
                              </div>
                              <p className="text-xs text-[#111827]/75">
                                {inq.serviceRequired} · {inq.budget} · {inq.timeline}
                              </p>
                              <p className="text-xs text-[#111827]/55 mt-1 truncate">
                                {inq.description}
                              </p>
                            </button>
                          ))
                        )}
                      </div>

                      <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E8EDF4] p-6">
                        {!selectedInquiry ? (
                          <p className="text-sm text-[#111827]/60 py-10 text-center">
                            Select an inquiry to inspect details, add private notes, or
                            contact the client directly.
                          </p>
                        ) : (
                          <div className="space-y-5">
                            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8EDF4]">
                              <div>
                                <h3 className="text-lg font-bold text-[#071B3B]">
                                  {selectedInquiry.fullName}
                                </h3>
                                <p className="text-xs text-[#111827]/65 mt-0.5">
                                  {selectedInquiry.businessName || 'Independent Client'}{' '}
                                  ·{' '}
                                  {selectedInquiry.createdAt
                                    ? new Date(selectedInquiry.createdAt).toLocaleString()
                                    : 'Recent'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(selectedInquiry)}
                                className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                                aria-label="Delete inquiry"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                              <div className="p-3 rounded-xl bg-[#E8EDF4]/40">
                                <span className="text-[#111827]/55 block">Email</span>
                                <span className="font-semibold text-[#071B3B]">
                                  {selectedInquiry.email}
                                </span>
                              </div>
                              <div className="p-3 rounded-xl bg-[#E8EDF4]/40">
                                <span className="text-[#111827]/55 block">Phone</span>
                                <span className="font-semibold font-mono text-[#071B3B]">
                                  {selectedInquiry.phone}
                                </span>
                              </div>
                              <div className="p-3 rounded-xl bg-[#E8EDF4]/40">
                                <span className="text-[#111827]/55 block">Service</span>
                                <span className="font-semibold text-[#071B3B]">
                                  {selectedInquiry.serviceRequired}
                                </span>
                              </div>
                              <div className="p-3 rounded-xl bg-[#E8EDF4]/40">
                                <span className="text-[#111827]/55 block">
                                  Budget &amp; Timeline
                                </span>
                                <span className="font-semibold text-[#071B3B]">
                                  {selectedInquiry.budget} · {selectedInquiry.timeline}
                                </span>
                              </div>
                            </div>

                            <div>
                              <p className="text-xs font-semibold text-[#071B3B] mb-1">
                                Project Description
                              </p>
                              <p className="text-sm text-[#111827]/80 leading-relaxed bg-[#E8EDF4]/25 p-3.5 rounded-xl border border-[#E8EDF4]">
                                {selectedInquiry.description}
                              </p>
                            </div>

                            {selectedInquiry.attachmentName && (
                              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#DCEEFF]/40 border border-[#168BFF]/25 text-xs">
                                <div className="flex items-center gap-2 text-[#071B3B] font-medium truncate">
                                  <Paperclip className="w-4 h-4 text-[#168BFF] shrink-0" />
                                  <span className="truncate">
                                    Attachment: {selectedInquiry.attachmentName}
                                  </span>
                                </div>
                                {selectedInquiry.attachmentUrl &&
                                  (/^https?:\/\//i.test(selectedInquiry.attachmentUrl) ||
                                    selectedInquiry.attachmentUrl.startsWith('/uploads/')) && (
                                    <a
                                      href={selectedInquiry.attachmentUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 font-semibold text-[#168BFF] hover:underline shrink-0"
                                    >
                                      Open File
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                              </div>
                            )}

                            <div className="flex flex-wrap gap-3">
                              <a
                                href={`https://wa.me/${selectedInquiry.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                                  `Hello ${selectedInquiry.fullName}, thank you for contacting SOLMONIX TECHNOLOGY regarding ${selectedInquiry.serviceRequired}.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#071B3B] text-white text-xs font-semibold hover:bg-[#168BFF] transition-colors"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                Contact on WhatsApp
                              </a>
                              <a
                                href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(
                                  `SOLMONIX TECHNOLOGY — Re: ${selectedInquiry.serviceRequired} Inquiry`
                                )}`}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E8EDF4] text-[#071B3B] text-xs font-semibold hover:border-[#168BFF]"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                Reply via Email
                              </a>
                            </div>

                            <div className="pt-4 border-t border-[#E8EDF4] space-y-3">
                              <div>
                                <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                                  Inquiry Status
                                </label>
                                <select
                                  value={inquiryStatusDraft}
                                  onChange={(e) =>
                                    setInquiryStatusDraft(e.target.value as InquiryStatus)
                                  }
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white"
                                >
                                  {INQUIRY_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                                  Private Admin Notes
                                </label>
                                <textarea
                                  rows={3}
                                  value={inquiryNotesDraft}
                                  onChange={(e) => setInquiryNotesDraft(e.target.value)}
                                  placeholder="Internal follow-up notes, quotes, call summaries..."
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={handleSaveInquiryUpdate}
                                disabled={savingInquiry}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#168BFF] text-white text-xs font-semibold hover:bg-[#071B3B] transition-colors"
                              >
                                <Save className="w-3.5 h-3.5" />
                                {savingInquiry ? 'Saving...' : 'Save Inquiry Update'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 2: MANAGE PORTFOLIO (Matching Screenshot 1 Card List) */}
            {/* ============================================================== */}
            {activeTab === 'portfolio' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#071B3B]">
                      Active Portfolio Case Studies
                    </h2>
                    <p className="text-xs sm:text-sm text-[#111827]/65 mt-0.5">
                      Adding, editing, or deleting a project updates the live Homepage
                      and Portfolio page immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewProjectForm}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add Project
                  </button>
                </div>

                {projectsList.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#E8EDF4] p-12 text-center space-y-3">
                    <p className="text-sm font-bold text-[#071B3B]">
                      No portfolio case studies yet.
                    </p>
                    <button
                      type="button"
                      onClick={openNewProjectForm}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#168BFF] text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      Add Your First Project
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {projectsList.map((proj) => (
                      <div
                        key={proj.id}
                        className="rounded-2xl border border-[#E8EDF4] bg-[#E8EDF4]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#168BFF]/40 transition-colors"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-20 h-14 rounded-xl overflow-hidden bg-[#071B3B] border border-[#E8EDF4] shrink-0">
                            <SafeImage
                              src={proj.thumbnailUrl}
                              alt={proj.title}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm sm:text-base font-bold text-[#071B3B] truncate">
                              {proj.title}
                            </p>
                            <p className="text-xs text-[#111827]/70 truncate">
                              {proj.category} ·{' '}
                              {proj.isDemo ? 'Demo Case Study' : 'Completed Work'}
                              {proj.tools?.length
                                ? ` · ${proj.tools.slice(0, 3).join(' · ')}`
                                : ''}
                            </p>
                            <p className="text-xs text-[#168BFF] truncate">
                              {proj.liveUrl ||
                                proj.clientIndustry ||
                                (proj.published ? 'Published' : 'Draft')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleToggleProjectPublish(proj)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] transition-colors"
                          >
                            {proj.published ? (
                              <>
                                <Eye className="w-3.5 h-3.5 text-[#168BFF]" />
                                Live
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5 text-[#111827]/50" />
                                Draft
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProjectForm(proj)}
                            className="px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(proj)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-white text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                            aria-label={`Delete ${proj.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 3: ADD NEW PROJECT (Matching Screenshot 3 Upload Format) */}
            {/* ============================================================== */}
            {activeTab === 'add-project' && (
              <form onSubmit={handleSaveProject} className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-[#071B3B]">
                      {projectForm.id ? 'Edit Portfolio Project' : 'Add New Project'}
                    </h2>
                    <p className="text-xs text-[#111827]/65 mt-0.5">
                      Upload a website screenshot or creative preview and publish
                      directly to your portfolio.
                    </p>
                  </div>
                  {projectForm.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setProjectForm({ ...EMPTY_PROJECT_FORM });
                        setActiveTab('portfolio');
                      }}
                      className="text-xs font-semibold text-[#111827]/65 hover:text-[#071B3B]"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                {/* Row 1: Client / Project Title + Industry / Service Area */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      Client / Project Title *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={140}
                      value={projectForm.title}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, title: e.target.value })
                      }
                      placeholder="e.g. Meridian Treasury — Corporate Platform"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm focus:outline-none focus:border-[#168BFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      Industry / Client Focus
                    </label>
                    <input
                      type="text"
                      value={projectForm.clientIndustry}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          clientIndustry: e.target.value,
                        })
                      }
                      placeholder="e.g. FinTech, Real Estate, E-Commerce"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm focus:outline-none focus:border-[#168BFF]"
                    />
                  </div>
                </div>

                {/* Row 2: Category + Platform & Tech */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      Category *
                    </label>
                    <select
                      value={projectForm.category}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          category: e.target.value as ServiceCategory,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white focus:outline-none focus:border-[#168BFF]"
                    >
                      {SERVICE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      Platform &amp; Tech Stack
                    </label>
                    <input
                      type="text"
                      value={toolsInput}
                      onChange={(e) => setToolsInput(e.target.value)}
                      placeholder="e.g. React, TypeScript, Tailwind CSS"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm focus:outline-none focus:border-[#168BFF]"
                    />
                  </div>
                </div>

                {/* Drag & Drop Website Screenshot / Preview Image Upload Zone */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#071B3B]">
                      Website Screenshot / Preview Image *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowManualImageUrl((prev) => !prev)}
                      className="text-xs font-semibold text-[#168BFF] hover:underline"
                    >
                      {showManualImageUrl ? 'Hide image URL input' : 'Or paste image URL'}
                    </button>
                  </div>

                  {projectForm.thumbnailUrl ? (
                    <div className="rounded-2xl border border-[#E8EDF4] p-4 bg-[#E8EDF4]/20 flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-full sm:w-44 aspect-[16/10] rounded-xl overflow-hidden bg-[#071B3B] border border-[#E8EDF4] shrink-0">
                        <SafeImage
                          src={projectForm.thumbnailUrl}
                          alt="Uploaded project preview"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                        <p className="text-xs font-semibold text-[#071B3B] truncate">
                          {projectForm.thumbnailUrl.startsWith('data:image/')
                            ? 'Optimized preview image ready for Cloud Firestore'
                            : projectForm.thumbnailUrl}
                        </p>
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingProjectImage ? 'Uploading...' : 'Replace Image'}
                            <input
                              type="file"
                              className="sr-only"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (f) uploadProjectFile(f, 'thumbnail');
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setProjectForm({ ...projectForm, thumbnailUrl: '' })
                            }
                            className="px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={handleDropProjectImage}
                      className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                        dragActive
                          ? 'border-[#168BFF] bg-[#DCEEFF]/30'
                          : 'border-[#E8EDF4] hover:border-[#168BFF]/60 bg-[#E8EDF4]/15'
                      }`}
                    >
                      <label className="cursor-pointer flex flex-col items-center justify-center gap-2">
                        <div className="w-11 h-11 rounded-xl bg-[#DCEEFF]/70 text-[#168BFF] flex items-center justify-center">
                          <Upload className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-semibold text-[#071B3B]">
                          {uploadingProjectImage
                            ? 'Uploading image...'
                            : 'Click to upload website image or drag & drop'}
                        </p>
                        <p className="text-xs text-[#111827]/60">
                          PNG, JPG, WEBP, or GIF up to 8 MB
                        </p>
                        <input
                          type="file"
                          className="sr-only"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) uploadProjectFile(f, 'thumbnail');
                          }}
                        />
                      </label>
                    </div>
                  )}

                  {showManualImageUrl && (
                    <input
                      type="text"
                      value={projectForm.thumbnailUrl}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, thumbnailUrl: e.target.value })
                      }
                      placeholder="/uploads/... or https://..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-xs font-mono"
                    />
                  )}
                </div>

                {/* Tagline / Key Highlight */}
                <div>
                  <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                    Tagline / Key Highlight * (min 10 characters)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={10}
                    maxLength={500}
                    value={projectForm.shortDescription}
                    onChange={(e) =>
                      setProjectForm({
                        ...projectForm,
                        shortDescription: e.target.value,
                      })
                    }
                    placeholder="e.g. Responsive web application with automated lead capture and analytics"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm focus:outline-none focus:border-[#168BFF]"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={projectForm.overview}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, overview: e.target.value })
                    }
                    placeholder="Describe the website purpose, workflow, design approach, and deliverables..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm focus:outline-none focus:border-[#168BFF]"
                  />
                </div>

                {/* Live URL + Video Attachment */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      Live Project URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={projectForm.liveUrl}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, liveUrl: e.target.value })
                      }
                      placeholder="https://example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      Video Walkthrough URL or MP4 Upload (Optional)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={projectForm.videoUrl}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, videoUrl: e.target.value })
                        }
                        placeholder="https://... or upload MP4"
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#E8EDF4] text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        MP4
                        <input
                          type="file"
                          className="sr-only"
                          accept="video/mp4,video/webm"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) uploadProjectFile(f, 'video');
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Case Study Details */}
                <details className="rounded-xl border border-[#E8EDF4] p-4 bg-[#E8EDF4]/15">
                  <summary className="text-xs font-semibold text-[#071B3B] cursor-pointer select-none">
                    Optional Case Study Breakdown (Challenge, Solution, Outcome, Extra
                    Screenshots)
                  </summary>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        Client Challenge
                      </label>
                      <textarea
                        rows={2}
                        value={projectForm.challenge}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, challenge: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E8EDF4] text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        SOLMONIX Solution
                      </label>
                      <textarea
                        rows={2}
                        value={projectForm.solution}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, solution: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E8EDF4] text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        Final Outcome
                      </label>
                      <textarea
                        rows={2}
                        value={projectForm.outcome}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, outcome: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#E8EDF4] text-xs bg-white"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-[#071B3B]">
                          Additional Screenshots (one URL per line)
                        </label>
                        <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#168BFF] hover:underline cursor-pointer">
                          <Upload className="w-3 h-3" />
                          Upload Screenshot
                          <input
                            type="file"
                            className="sr-only"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (f) uploadProjectFile(f, 'screenshot');
                            }}
                          />
                        </label>
                      </div>
                      <textarea
                        rows={2}
                        value={screenshotsInput}
                        onChange={(e) => setScreenshotsInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8EDF4] text-xs font-mono bg-white"
                      />
                    </div>
                  </div>
                </details>

                <div className="flex flex-wrap items-center gap-6">
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#071B3B]">
                    <input
                      type="checkbox"
                      checked={projectForm.published}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, published: e.target.checked })
                      }
                    />
                    Publish on live portfolio
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#071B3B]">
                    <input
                      type="checkbox"
                      checked={projectForm.featured}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, featured: e.target.checked })
                      }
                    />
                    Feature on Homepage
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#071B3B]">
                    <input
                      type="checkbox"
                      checked={projectForm.isDemo}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, isDemo: e.target.checked })
                      }
                    />
                    Mark as Demo Case Study
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProject || uploadingProjectImage}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] disabled:opacity-60 transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    {savingProject
                      ? 'Saving Project...'
                      : projectForm.id
                        ? 'Save Project Changes'
                        : 'Publish Project to Portfolio'}
                  </button>
                </div>
              </form>
            )}

            {/* ============================================================== */}
            {/* TAB 4: MEDIA LIBRARY */}
            {/* ============================================================== */}
            {activeTab === 'media' && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-[#E8EDF4]/25 border border-[#E8EDF4] p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-4">
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Asset Title
                    </label>
                    <input
                      type="text"
                      value={mediaTitle}
                      onChange={(e) => setMediaTitle(e.target.value)}
                      placeholder="e.g., Fintech Dashboard Hero"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Media Category
                    </label>
                    <select
                      value={mediaCategory}
                      onChange={(e) =>
                        setMediaCategory(e.target.value as MediaCategory)
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white"
                    >
                      {MEDIA_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-4">
                    <label className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors cursor-pointer">
                      <Upload className="w-4 h-4" />
                      {mediaUploading ? 'Uploading...' : 'Upload Media File'}
                      <input
                        type="file"
                        onChange={handleMediaFileUpload}
                        disabled={mediaUploading}
                        className="sr-only"
                        accept="image/*,video/mp4,video/webm,.pdf"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#E8EDF4]/40 border border-[#E8EDF4] w-fit">
                  {(['All', ...MEDIA_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setMediaFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        mediaFilter === cat
                          ? 'bg-[#071B3B] text-white'
                          : 'text-[#111827]/70 hover:text-[#071B3B]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {filteredMedia.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#E8EDF4] p-10 text-center text-sm text-[#111827]/60">
                    No uploaded media assets in this category yet. Upload images,
                    logos, screenshots, or videos above.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredMedia.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white border border-[#E8EDF4] overflow-hidden flex flex-col justify-between"
                      >
                        <div className="aspect-[16/10] bg-[#071B3B] overflow-hidden">
                          {item.mimeType.startsWith('video/') ? (
                            <video
                              src={item.url}
                              controls
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <SafeImage
                              src={item.url}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="p-4 space-y-2">
                          <p className="text-xs text-[#168BFF] font-semibold">
                            {item.category}
                          </p>
                          <p className="text-sm font-bold text-[#071B3B] truncate">
                            {item.title}
                          </p>
                          <div className="flex items-center justify-between pt-2 border-t border-[#E8EDF4]">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(item.url);
                                setCopiedUrl(item.id);
                                setTimeout(() => setCopiedUrl(''), 1500);
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#071B3B] hover:text-[#168BFF]"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              {copiedUrl === item.id ? 'Copied URL' : 'Copy URL'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMedia(item)}
                              className="text-xs font-semibold text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 5: WEBSITE CONTENT MANAGEMENT */}
            {/* ============================================================== */}
            {activeTab === 'content' && (
              <div className="space-y-6">
                <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#E8EDF4]/40 border border-[#E8EDF4] w-fit">
                  {(
                    [
                      { id: 'home', label: 'Homepage & Stats' },
                      { id: 'about', label: 'About & Portrait' },
                      { id: 'services', label: 'Services' },
                      { id: 'testimonials', label: 'Testimonials' },
                      { id: 'contact', label: 'Contact Info' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setContentSubTab(t.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
                        contentSubTab === t.id
                          ? 'bg-[#071B3B] text-white'
                          : 'text-[#111827]/70 hover:text-[#071B3B]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {contentSubTab === 'home' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                          Hero Introductory Label
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.heroLabel}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              heroLabel: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                          Availability Indicator Text
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.availabilityText}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              availabilityText: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        Hero Main Headline
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.heroHeadline}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            heroHeadline: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        Hero Supporting Text
                      </label>
                      <textarea
                        rows={3}
                        value={settingsDraft.heroSubheadline}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            heroSubheadline: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E8EDF4]">
                      {settingsDraft.stats.map((stat, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl border border-[#E8EDF4] space-y-2.5"
                        >
                          <div className="grid grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={stat.value}
                              onChange={(e) => {
                                const next = [...settingsDraft.stats];
                                next[idx] = { ...stat, value: e.target.value };
                                setSettingsDraft({ ...settingsDraft, stats: next });
                              }}
                              className="px-3 py-2 rounded-lg border border-[#E8EDF4] text-sm font-mono font-bold"
                            />
                            <input
                              type="text"
                              value={stat.label}
                              onChange={(e) => {
                                const next = [...settingsDraft.stats];
                                next[idx] = { ...stat, label: e.target.value };
                                setSettingsDraft({ ...settingsDraft, stats: next });
                              }}
                              className="px-3 py-2 rounded-lg border border-[#E8EDF4] text-sm"
                            />
                          </div>
                          <input
                            type="text"
                            value={stat.context}
                            onChange={(e) => {
                              const next = [...settingsDraft.stats];
                              next[idx] = { ...stat, context: e.target.value };
                              setSettingsDraft({ ...settingsDraft, stats: next });
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-[#E8EDF4] text-xs"
                          />
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveSiteSettings}
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      {savingSettings ? 'Saving...' : 'Save Live Website Changes'}
                    </button>
                  </div>
                )}

                {contentSubTab === 'about' && (
                  <div className="space-y-5">
                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        About Headline
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.aboutHeadline}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            aboutHeadline: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        Professional Bio
                      </label>
                      <textarea
                        rows={4}
                        value={settingsDraft.aboutBio}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            aboutBio: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                          Creative Philosophy
                        </label>
                        <textarea
                          rows={3}
                          value={settingsDraft.aboutPhilosophy}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              aboutPhilosophy: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                          Problem-Solving Approach
                        </label>
                        <textarea
                          rows={3}
                          value={settingsDraft.aboutApproach}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              aboutApproach: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        Founder Portrait URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={settingsDraft.founderPortraitUrl}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              founderPortraitUrl: e.target.value,
                            })
                          }
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm font-mono"
                        />
                        <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E8EDF4] text-xs font-semibold cursor-pointer hover:border-[#168BFF]">
                          <Upload className="w-3.5 h-3.5" />
                          Upload Portrait
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={async (e) => {
                              const inputEl = e.target;
                              const file = inputEl.files?.[0];
                              inputEl.value = '';
                              if (!file) return;
                              try {
                                const up = await uploadPortfolioImage(file, isAdmin);
                                setSettingsDraft({
                                  ...settingsDraft,
                                  founderPortraitUrl: up.url,
                                });
                                setBannerMessage({
                                  type: 'success',
                                  text: 'Portrait uploaded. Click Save About Page to apply.',
                                });
                              } catch (err) {
                                setBannerMessage({
                                  type: 'error',
                                  text: extractReadableError(err, 'Portrait upload failed.'),
                                });
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveSiteSettings}
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      {savingSettings ? 'Saving...' : 'Save About Page'}
                    </button>
                  </div>
                )}

                {contentSubTab === 'services' && (
                  <div className="space-y-5">
                    {settingsDraft.services.map((svc, idx) => (
                      <div
                        key={svc.id}
                        className="p-4 rounded-xl border border-[#E8EDF4] space-y-2.5"
                      >
                        <p className="text-sm font-bold text-[#071B3B]">
                          {idx + 1}. {svc.title}
                        </p>
                        <input
                          type="text"
                          value={svc.shortDesc}
                          onChange={(e) => {
                            const next = [...settingsDraft.services];
                            next[idx] = { ...svc, shortDesc: e.target.value };
                            setSettingsDraft({ ...settingsDraft, services: next });
                          }}
                          className="w-full px-3.5 py-2 rounded-lg border border-[#E8EDF4] text-sm"
                        />
                        <textarea
                          rows={2}
                          value={svc.fullDesc}
                          onChange={(e) => {
                            const next = [...settingsDraft.services];
                            next[idx] = { ...svc, fullDesc: e.target.value };
                            setSettingsDraft({ ...settingsDraft, services: next });
                          }}
                          className="w-full px-3.5 py-2 rounded-lg border border-[#E8EDF4] text-sm"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleSaveSiteSettings}
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      {savingSettings ? 'Saving...' : 'Save Services'}
                    </button>
                  </div>
                )}

                {contentSubTab === 'testimonials' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-[#111827]/75">
                        Replace placeholders with verified client reviews.
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingTestimonial({
                            clientName: '',
                            role: '',
                            company: '',
                            quote: '',
                            projectType: 'Website Development',
                            isPlaceholder: false,
                            published: true,
                            displayOrder: testimonialsList.length + 1,
                          })
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#168BFF] text-white text-xs font-semibold"
                      >
                        <Plus className="w-4 h-4" />
                        Add Testimonial
                      </button>
                    </div>

                    {editingTestimonial && (
                      <form
                        onSubmit={handleSaveTestimonial}
                        className="rounded-xl border border-[#168BFF]/40 p-5 space-y-4 bg-[#E8EDF4]/15"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <input
                            type="text"
                            required
                            minLength={2}
                            maxLength={120}
                            placeholder="Client Name *"
                            value={editingTestimonial.clientName}
                            onChange={(e) =>
                              setEditingTestimonial({
                                ...editingTestimonial,
                                clientName: e.target.value,
                              })
                            }
                            className="px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white"
                          />
                          <input
                            type="text"
                            required
                            minLength={2}
                            maxLength={120}
                            placeholder="Role *"
                            value={editingTestimonial.role}
                            onChange={(e) =>
                              setEditingTestimonial({
                                ...editingTestimonial,
                                role: e.target.value,
                              })
                            }
                            className="px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white"
                          />
                          <input
                            type="text"
                            required
                            minLength={1}
                            maxLength={120}
                            placeholder="Company *"
                            value={editingTestimonial.company}
                            onChange={(e) =>
                              setEditingTestimonial({
                                ...editingTestimonial,
                                company: e.target.value,
                              })
                            }
                            className="px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white"
                          />
                        </div>
                        <textarea
                          rows={3}
                          required
                          minLength={5}
                          maxLength={1200}
                          placeholder="Client testimonial quote *"
                          value={editingTestimonial.quote}
                          onChange={(e) =>
                            setEditingTestimonial({
                              ...editingTestimonial,
                              quote: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white"
                        />
                        <div className="flex items-center gap-4">
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-[#071B3B] text-white text-xs font-semibold"
                          >
                            Save Testimonial
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTestimonial(null)}
                            className="text-xs font-semibold text-[#111827]/60"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {testimonialsList.map((t) => (
                        <div
                          key={t.id}
                          className="rounded-xl border border-[#E8EDF4] p-5 flex flex-col justify-between space-y-4"
                        >
                          <div>
                            <p className="text-xs font-semibold text-[#168BFF] mb-2">
                              {t.isPlaceholder ? 'Editable Placeholder' : 'Verified Client'}
                            </p>
                            <p className="text-sm text-[#111827]/80 mb-3">
                              &ldquo;{t.quote}&rdquo;
                            </p>
                            <p className="text-sm font-bold text-[#071B3B]">
                              {t.clientName}
                            </p>
                            <p className="text-xs text-[#111827]/60">
                              {t.role} · {t.company}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 pt-3 border-t border-[#E8EDF4]">
                            <button
                              type="button"
                              onClick={() => setEditingTestimonial({ ...t })}
                              className="text-xs font-semibold text-[#071B3B] hover:text-[#168BFF]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTestimonial(t)}
                              className="text-xs font-semibold text-red-600"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {contentSubTab === 'contact' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                          Contact Email
                        </label>
                        <input
                          type="email"
                          value={settingsDraft.contactEmail}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              contactEmail: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                          WhatsApp Number
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.whatsappNumber}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              whatsappNumber: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                          Primary Telephone
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.primaryPhone}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              primaryPhone: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                          Alternative Telephone
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.altPhone}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              altPhone: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm font-mono"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveSiteSettings}
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      {savingSettings ? 'Saving...' : 'Save Contact Information'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 6: CHANGE PASSWORD */}
            {/* ============================================================== */}
            {activeTab === 'password' && (
              <div className="max-w-lg space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-[#071B3B]">
                    Change CMS Access Password
                  </h2>
                  <p className="text-xs sm:text-sm text-[#111827]/65 mt-0.5">
                    Update the password used to unlock SOLMONIX CMS &amp; Admin
                    Control. Your new password is hashed securely on the server.
                  </p>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      Current Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPwd ? 'text' : 'password'}
                        required
                        value={currentPwd}
                        onChange={(e) => setCurrentPwd(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-[#E8EDF4] text-sm focus:outline-none focus:border-[#168BFF]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPwd((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#111827]/50 hover:text-[#071B3B]"
                        aria-label="Toggle current password visibility"
                      >
                        {showCurrentPwd ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      New Password * (minimum 6 characters)
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPwd ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-[#E8EDF4] text-sm focus:outline-none focus:border-[#168BFF]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPwd((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#111827]/50 hover:text-[#071B3B]"
                        aria-label="Toggle new password visibility"
                      >
                        {showNewPwd ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                      Confirm New Password *
                    </label>
                    <input
                      type={showNewPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm focus:outline-none focus:border-[#168BFF]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changingPwd}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] disabled:opacity-60 transition-colors"
                  >
                    <KeyRound className="w-4 h-4" />
                    {changingPwd ? 'Updating Password...' : 'Update CMS Password'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
