import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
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
  adminFetchActivities,
  adminFetchAllProjects,
  adminFetchInquiries,
  adminFetchMedia,
  adminFetchTestimonials,
  adminSaveProject,
  adminSaveSiteSettings,
  adminSaveTestimonial,
  adminSeedInitialDatabase,
  adminUpdateInquiry,
  uploadFileToServer,
} from '../services/firestoreService';
import {
  AdminActivity,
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

type AdminTab = 'overview' | 'projects' | 'inquiries' | 'media' | 'content';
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
  featured: false,
  published: true,
  overview: '',
  challenge: '',
  solution: '',
  outcome: '',
  tools: ['React', 'TypeScript'],
  displayOrder: 1,
};

export const AdminDashboardPage: React.FC = () => {
  const {
    authUser,
    authReady,
    isAdmin,
    navigate,
    siteSettings,
    refreshPublicData,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('home');

  const [projectsList, setProjectsList] = useState<ProjectItem[]>([]);
  const [inquiriesList, setInquiriesList] = useState<ClientInquiry[]>([]);
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [testimonialsList, setTestimonialsList] = useState<TestimonialItem[]>([]);
  const [activitiesList, setActivitiesList] = useState<AdminActivity[]>([]);
  const [settingsDraft, setSettingsDraft] = useState<WebsiteSettings>(
    DEFAULT_SITE_SETTINGS
  );

  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const isInIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  // Project Editor State
  const [editingProject, setEditingProject] = useState<
    (Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) | null
  >(null);
  const [toolsInput, setToolsInput] = useState('');
  const [screenshotsInput, setScreenshotsInput] = useState('');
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

  const [savingSettings, setSavingSettings] = useState(false);

  const actorEmail = authUser?.email || 'solmonix.tech@gmail.com';

  const loadAdminWorkspace = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [projs, inqs, meds, tests, acts] = await Promise.all([
        adminFetchAllProjects(),
        adminFetchInquiries(),
        adminFetchMedia(),
        adminFetchTestimonials(),
        adminFetchActivities(),
      ]);
      setProjectsList(projs);
      setInquiriesList(inqs);
      setMediaList(meds);
      setTestimonialsList(tests);
      setActivitiesList(acts);
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load admin records.',
      });
    } finally {
      setLoadingAdminData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminWorkspace();
    }
  }, [authReady, isAdmin, loadAdminWorkspace]);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code;
      if (code) {
        setAuthError(formatFirebaseAuthError(err));
      }
    });
  }, []);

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
        return 'Your browser blocked or closed the Google sign-in popup inside the embedded preview. Click "Open Admin Portal in New Tab" below to sign in cleanly.';
      }
      return 'The Google sign-in popup was blocked or closed. Allow popups for this site or use "Sign In via Redirect" below.';
    }
    if (code === 'auth/unauthorized-domain') {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Domain "${host}" is not authorized in Firebase Authentication. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Google Sign-In is disabled in Firebase Authentication. Enable Google under Firebase Console → Authentication → Sign-in method.';
    }
    return rawMsg || 'Sign-in failed. Please try again.';
  }

  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setAuthError('');
    setSigningIn(true);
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
      setSigningIn(false);
    }
  };

  const handleRedirectSignIn = async () => {
    if (signingIn) return;
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithRedirect(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSwitchAccount = async () => {
    setAuthError('');
    try {
      await signOut(auth);
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    }
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setBannerMessage(null);
    try {
      await adminSeedInitialDatabase(actorEmail);
      await Promise.all([loadAdminWorkspace(), refreshPublicData()]);
      setBannerMessage({
        type: 'success',
        text: 'Default portfolio projects, testimonials, and website settings initialized in Firestore.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Initialization failed.',
      });
    } finally {
      setSeeding(false);
    }
  };

  // Overview KPIs
  const kpis = useMemo(() => {
    const totalProjects = projectsList.length;
    const publishedProjects = projectsList.filter((p) => p.published).length;
    const draftProjects = totalProjects - publishedProjects;
    const totalInquiries = inquiriesList.length;
    const newInquiries = inquiriesList.filter((i) => i.status === 'New').length;
    const pendingInquiries = inquiriesList.filter(
      (i) => i.status === 'Contacted' || i.status === 'In Progress'
    ).length;
    return {
      totalProjects,
      publishedProjects,
      draftProjects,
      totalInquiries,
      newInquiries,
      pendingInquiries,
    };
  }, [projectsList, inquiriesList]);

  // Project Handlers
  const openNewProjectEditor = () => {
    setEditingProject({
      ...EMPTY_PROJECT_FORM,
      displayOrder: projectsList.length + 1,
    });
    setToolsInput('React, TypeScript, Tailwind CSS');
    setScreenshotsInput('');
  };

  const openEditProject = (proj: ProjectItem) => {
    setEditingProject({ ...proj });
    setToolsInput((proj.tools || []).join(', '));
    setScreenshotsInput((proj.screenshots || []).join('\n'));
  };

  const handleProjectImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'thumbnail' | 'screenshot' | 'video'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !editingProject) return;
    try {
      const uploaded = await uploadFileToServer(file);
      if (target === 'thumbnail') {
        setEditingProject({ ...editingProject, thumbnailUrl: uploaded.url });
      } else if (target === 'video') {
        setEditingProject({ ...editingProject, videoUrl: uploaded.url });
      } else {
        const nextList = screenshotsInput
          ? `${screenshotsInput}\n${uploaded.url}`
          : uploaded.url;
        setScreenshotsInput(nextList);
      }
      setBannerMessage({
        type: 'success',
        text: `Uploaded ${uploaded.filename} successfully.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Upload failed.',
      });
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    setSavingProject(true);
    setBannerMessage(null);
    try {
      const computedSlug =
        editingProject.slug.trim() ||
        editingProject.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      const parsedTools = toolsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const parsedScreenshots = screenshotsInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await adminSaveProject(
        {
          ...editingProject,
          slug: computedSlug || `project-${Date.now()}`,
          tools: parsedTools,
          screenshots: parsedScreenshots,
        },
        actorEmail
      );
      setEditingProject(null);
      await Promise.all([loadAdminWorkspace(), refreshPublicData()]);
      setBannerMessage({
        type: 'success',
        text: 'Project saved and synchronized with public portfolio.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save project.',
      });
    } finally {
      setSavingProject(false);
    }
  };

  const handleToggleProjectPublish = async (proj: ProjectItem) => {
    try {
      await adminSaveProject({ ...proj, published: !proj.published }, actorEmail);
      await Promise.all([loadAdminWorkspace(), refreshPublicData()]);
      setBannerMessage({
        type: 'success',
        text: `${proj.title} is now ${!proj.published ? 'Published' : 'Unpublished'}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update status.',
      });
    }
  };

  const handleDeleteProject = async (proj: ProjectItem) => {
    try {
      await adminDeleteProject(proj.id, proj.title, actorEmail);
      await Promise.all([loadAdminWorkspace(), refreshPublicData()]);
      setBannerMessage({
        type: 'success',
        text: `Deleted project "${proj.title}".`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete project.',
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
    if (!selectedInquiry) return;
    setSavingInquiry(true);
    try {
      await adminUpdateInquiry(
        selectedInquiry.id,
        { status: inquiryStatusDraft, notes: inquiryNotesDraft },
        selectedInquiry.fullName,
        actorEmail
      );
      await loadAdminWorkspace();
      setSelectedInquiry({
        ...selectedInquiry,
        status: inquiryStatusDraft,
        notes: inquiryNotesDraft,
      });
      setBannerMessage({
        type: 'success',
        text: `Updated inquiry for ${selectedInquiry.fullName}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update inquiry.',
      });
    } finally {
      setSavingInquiry(false);
    }
  };

  const handleDeleteInquiry = async (inq: ClientInquiry) => {
    try {
      await adminDeleteInquiry(inq.id, inq.fullName, actorEmail);
      if (selectedInquiry?.id === inq.id) setSelectedInquiry(null);
      await loadAdminWorkspace();
      setBannerMessage({
        type: 'success',
        text: `Deleted inquiry from ${inq.fullName}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete inquiry.',
      });
    }
  };

  // Media Handlers
  const handleMediaFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaUploading(true);
    setBannerMessage(null);
    try {
      const uploaded = await uploadFileToServer(file);
      await adminCreateMedia(
        {
          title: mediaTitle.trim() || uploaded.filename,
          category: mediaCategory,
          url: uploaded.url,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
        },
        actorEmail
      );
      setMediaTitle('');
      await loadAdminWorkspace();
      setBannerMessage({
        type: 'success',
        text: `Uploaded "${uploaded.filename}" to Media Library.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Media upload failed.',
      });
    } finally {
      setMediaUploading(false);
    }
  };

  const handleDeleteMedia = async (item: MediaItem) => {
    try {
      await adminDeleteMedia(item.id, item.title, actorEmail);
      await loadAdminWorkspace();
      setBannerMessage({ type: 'success', text: `Removed "${item.title}".` });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete media.',
      });
    }
  };

  // Website Content Handlers
  const handleSaveSiteSettings = async () => {
    setSavingSettings(true);
    setBannerMessage(null);
    try {
      await adminSaveSiteSettings(settingsDraft, actorEmail);
      await Promise.all([loadAdminWorkspace(), refreshPublicData()]);
      setBannerMessage({
        type: 'success',
        text: 'Website content & settings saved live.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial) return;
    try {
      await adminSaveTestimonial(editingTestimonial, actorEmail);
      setEditingTestimonial(null);
      await Promise.all([loadAdminWorkspace(), refreshPublicData()]);
      setBannerMessage({
        type: 'success',
        text: 'Testimonial saved and updated on public site.',
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save testimonial.',
      });
    }
  };

  const handleDeleteTestimonial = async (item: TestimonialItem) => {
    try {
      await adminDeleteTestimonial(item.id, item.clientName, actorEmail);
      await Promise.all([loadAdminWorkspace(), refreshPublicData()]);
      setBannerMessage({ type: 'success', text: 'Testimonial removed.' });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete testimonial.',
      });
    }
  };

  // Auth Loading Gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#071B3B] text-white flex items-center justify-center p-6">
        <p className="text-sm text-[#DCEEFF]">Verifying admin session...</p>
      </div>
    );
  }

  // Unauthenticated Gate
  if (!authUser) {
    return (
      <div className="min-h-screen bg-[#071B3B] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white/5 border border-white/15 p-8 space-y-6">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-black flex items-center justify-center border border-white/15">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="SOLMONIX TECHNOLOGY"
                className="w-8 h-8 object-contain"
                referrerPolicy="no-referrer"
              />
            </span>
            <div>
              <h1 className="text-lg font-bold">SOLMONIX Admin Portal</h1>
              <p className="text-xs text-[#DCEEFF]/70">
                Private Studio Management &amp; CMS
              </p>
            </div>
          </div>

          <p className="text-sm text-[#E8EDF4]/80 leading-relaxed">
            Sign in with your authorized administrator Google account (
            <span className="font-mono text-[#DCEEFF]">solmonix.tech@gmail.com</span>)
            to manage projects, client inquiries, media assets, and live website copy.
          </p>

          {authError && (
            <div className="text-xs text-red-200 bg-red-950/60 border border-red-400/35 rounded-lg p-3.5 leading-relaxed">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-white hover:text-[#071B3B] disabled:opacity-60 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              {signingIn ? 'Opening Google Sign-In...' : 'Sign In with Google'}
            </button>

            {isInIframe ? (
              <a
                href="/#/admin"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-white/20 bg-white/5 text-white text-xs font-semibold hover:bg-white/15 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Admin Portal in New Tab
              </a>
            ) : (
              <button
                type="button"
                onClick={handleRedirectSignIn}
                disabled={signingIn}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-white/20 bg-white/5 text-white text-xs font-semibold hover:bg-white/15 disabled:opacity-60 transition-colors"
              >
                Sign In via Full-Page Redirect
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full text-center text-xs text-[#DCEEFF]/70 hover:text-white transition-colors"
          >
            Return to Public Website
          </button>
        </div>
      </div>
    );
  }

  // Signed in, but NOT authorized admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#071B3B] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white/5 border border-white/15 p-8 space-y-5">
          <div className="flex items-center gap-3 text-amber-300">
            <ShieldAlert className="w-6 h-6" />
            <h1 className="text-lg font-bold">Administrator Access Required</h1>
          </div>
          <p className="text-sm text-[#E8EDF4]/80 leading-relaxed">
            Signed in as <span className="font-mono">{authUser.email}</span>. This
            account does not have administrator permissions for SOLMONIX TECHNOLOGY.
            Please sign in with <span className="font-mono text-[#DCEEFF]">solmonix.tech@gmail.com</span>.
          </p>
          {authError && (
            <p className="text-xs text-red-200 bg-red-950/60 border border-red-400/35 rounded-lg p-3">
              {authError}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSwitchAccount}
              className="px-4 py-2.5 rounded-lg bg-[#168BFF] text-white text-sm font-semibold hover:bg-white hover:text-[#071B3B] transition-colors"
            >
              Switch Google Account
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2.5 rounded-lg bg-white text-[#071B3B] text-sm font-semibold"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2.5 rounded-lg border border-white/20 text-sm text-white"
            >
              Public Website
            </button>
          </div>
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

  return (
    <div className="min-h-screen bg-[#E8EDF4]/50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#071B3B] text-white shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10">
        <div>
          <div className="p-5 border-b border-white/10 flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-black flex items-center justify-center border border-white/15 shrink-0">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="SOLMONIX"
                className="w-7 h-7 object-contain"
                referrerPolicy="no-referrer"
              />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">SOLMONIX Admin</p>
              <p className="text-[11px] text-[#DCEEFF]/70 truncate">
                {authUser.email}
              </p>
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {(
              [
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'projects', label: 'Projects', icon: FolderKanban },
                { id: 'inquiries', label: 'Client Inquiries', icon: Inbox },
                { id: 'media', label: 'Media Library', icon: ImageIcon },
                { id: 'content', label: 'Website Content', icon: FileText },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#168BFF] text-white font-semibold'
                      : 'text-[#E8EDF4]/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'inquiries' && kpis.newInquiries > 0 && (
                    <span className="ml-auto text-xs font-mono bg-white/20 px-1.5 py-0.5 rounded tabular-nums">
                      {kpis.newInquiries}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
          >
            <Globe className="w-4 h-4" />
            View Live Website
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-[#E8EDF4]/70 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E8EDF4]">
          <div>
            <p className="text-xs text-[#111827]/60">
              Admin Workspace /{' '}
              <span className="capitalize font-medium text-[#071B3B]">
                {activeTab}
              </span>
            </p>
            <h1 className="text-2xl font-bold text-[#071B3B] mt-0.5 capitalize">
              {activeTab === 'content' ? 'Website Content Management' : activeTab}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('projects');
                openNewProjectEditor();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#168BFF] text-white text-xs font-semibold hover:bg-[#071B3B] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Upload Website / Work
            </button>
            {projectsList.length === 0 && !loadingAdminData && (
              <button
                type="button"
                onClick={handleSeedDatabase}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#071B3B] text-white text-xs font-semibold hover:bg-[#168BFF] transition-colors"
              >
                <Database className="w-4 h-4" />
                {seeding
                  ? 'Initializing Database...'
                  : 'Initialize Default Content in Firestore'}
              </button>
            )}
          </div>
        </div>

        {bannerMessage && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-4 border ${
              bannerMessage.type === 'success'
                ? 'bg-[#DCEEFF]/60 border-[#168BFF]/30 text-[#071B3B]'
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
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total Projects', value: kpis.totalProjects },
                { label: 'Published Projects', value: kpis.publishedProjects },
                { label: 'Draft Projects', value: kpis.draftProjects },
                { label: 'Total Inquiries', value: kpis.totalInquiries },
                { label: 'New Inquiries', value: kpis.newInquiries },
                { label: 'Pending Inquiries', value: kpis.pendingInquiries },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-white border border-[#E8EDF4] p-5"
                >
                  <p className="text-xs text-[#111827]/60">{stat.label}</p>
                  <p className="text-2xl font-extrabold text-[#071B3B] font-mono tabular-nums mt-1.5">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Recent Inquiries */}
              <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E8EDF4] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold text-[#071B3B]">
                    Recent Client Inquiries
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inquiries')}
                    className="text-xs font-semibold text-[#168BFF] hover:underline"
                  >
                    Manage All
                  </button>
                </div>

                {inquiriesList.length === 0 ? (
                  <p className="text-sm text-[#111827]/60 py-6">
                    No client inquiries submitted yet. New submissions from the Contact
                    page or Project Assistant will appear here immediately.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E8EDF4]">
                    {inquiriesList.slice(0, 5).map((inq) => (
                      <div
                        key={inq.id}
                        className="py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#071B3B] truncate">
                            {inq.fullName}{' '}
                            <span className="font-normal text-[#111827]/60">
                              · {inq.serviceRequired}
                            </span>
                          </p>
                          <p className="text-xs text-[#111827]/60 truncate">
                            {inq.budget} · {inq.timeline}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            openInquiryDetail(inq);
                            setActiveTab('inquiries');
                          }}
                          className="text-xs font-semibold text-[#168BFF] hover:underline shrink-0"
                        >
                          {inq.status} · Review
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Activities */}
              <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E8EDF4] p-6">
                <h2 className="text-base font-bold text-[#071B3B] mb-4">
                  Recent Admin Activities
                </h2>
                {activitiesList.length === 0 ? (
                  <p className="text-sm text-[#111827]/60 py-6">
                    Admin activity history will log here as you create, publish, or
                    update portfolio records.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E8EDF4]">
                    {activitiesList.slice(0, 7).map((act) => (
                      <div key={act.id} className="py-3 text-xs">
                        <p className="font-semibold text-[#071B3B]">
                          {act.action}
                        </p>
                        <p className="text-[#111827]/65 mt-0.5">
                          {act.target} ·{' '}
                          {act.createdAt
                            ? new Date(act.createdAt).toLocaleString()
                            : 'Just now'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PROJECTS MANAGEMENT */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#111827]/75">
                Add, edit, publish/unpublish, and manage portfolio case studies.
                Published items sync directly to the public portfolio.
              </p>
              <button
                type="button"
                onClick={openNewProjectEditor}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Project
              </button>
            </div>

            {editingProject && (
              <form
                onSubmit={handleSaveProject}
                className="rounded-2xl bg-white border border-[#168BFF]/40 p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#E8EDF4]">
                  <h2 className="text-lg font-bold text-[#071B3B]">
                    {editingProject.id ? 'Edit Project' : 'New Portfolio Project'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingProject(null)}
                    className="text-xs font-semibold text-[#111827]/60 hover:text-[#071B3B]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Project Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProject.title}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, title: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Category *
                    </label>
                    <select
                      value={editingProject.category}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          category: e.target.value as ServiceCategory,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm bg-white"
                    >
                      {SERVICE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Slug
                    </label>
                    <input
                      type="text"
                      value={editingProject.slug}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, slug: e.target.value })
                      }
                      placeholder="auto-generated-from-title"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Client Industry
                    </label>
                    <input
                      type="text"
                      value={editingProject.clientIndustry}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          clientIndustry: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      value={editingProject.displayOrder}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          displayOrder: Number(e.target.value) || 1,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                    Short Description *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={editingProject.shortDescription}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        shortDescription: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Thumbnail Image URL *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={editingProject.thumbnailUrl}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            thumbnailUrl: e.target.value,
                          })
                        }
                        placeholder="/uploads/... or /src/assets/images/..."
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm font-mono"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#E8EDF4] text-xs font-semibold text-[#071B3B] hover:border-[#168BFF] cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        Upload
                        <input
                          type="file"
                          className="sr-only"
                          accept="image/*"
                          onChange={(e) => handleProjectImageUpload(e, 'thumbnail')}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Live Project URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={editingProject.liveUrl}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, liveUrl: e.target.value })
                      }
                      placeholder="https://..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Screenshots (one URL per line)
                    </label>
                    <textarea
                      rows={3}
                      value={screenshotsInput}
                      onChange={(e) => setScreenshotsInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-xs font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 mt-1.5 text-xs font-semibold text-[#168BFF] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload &amp; append screenshot
                      <input
                        type="file"
                        className="sr-only"
                        accept="image/*"
                        onChange={(e) => handleProjectImageUpload(e, 'screenshot')}
                      />
                    </label>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        Video URL (Optional MP4/WebM or link)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editingProject.videoUrl}
                          onChange={(e) =>
                            setEditingProject({
                              ...editingProject,
                              videoUrl: e.target.value,
                            })
                          }
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                        />
                        <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#E8EDF4] text-xs font-semibold text-[#071B3B] cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          Video
                          <input
                            type="file"
                            className="sr-only"
                            accept="video/mp4,video/webm"
                            onChange={(e) => handleProjectImageUpload(e, 'video')}
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                        Technologies &amp; Tools (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={toolsInput}
                        onChange={(e) => setToolsInput(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Case Study Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E8EDF4]">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Overview
                    </label>
                    <textarea
                      rows={3}
                      value={editingProject.overview}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, overview: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Project Challenge
                    </label>
                    <textarea
                      rows={3}
                      value={editingProject.challenge}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, challenge: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      SOLMONIX Solution
                    </label>
                    <textarea
                      rows={3}
                      value={editingProject.solution}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, solution: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Final Outcome
                    </label>
                    <textarea
                      rows={3}
                      value={editingProject.outcome}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, outcome: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <label className="inline-flex items-center gap-2 text-sm text-[#071B3B]">
                    <input
                      type="checkbox"
                      checked={editingProject.published}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          published: e.target.checked,
                        })
                      }
                    />
                    Published on live portfolio
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-[#071B3B]">
                    <input
                      type="checkbox"
                      checked={editingProject.featured}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          featured: e.target.checked,
                        })
                      }
                    />
                    Featured on Homepage
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-[#071B3B]">
                    <input
                      type="checkbox"
                      checked={editingProject.isDemo}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          isDemo: e.target.checked,
                        })
                      }
                    />
                    Identify as Demonstration Case Study
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProject}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    {savingProject ? 'Saving...' : 'Save Project'}
                  </button>
                </div>
              </form>
            )}

            {/* Projects Table */}
            <div className="rounded-2xl bg-white border border-[#E8EDF4] overflow-hidden">
              {projectsList.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#111827]/65">
                  No projects stored in Firestore yet. Click &ldquo;Initialize Default
                  Content in Firestore&rdquo; or &ldquo;Add Project&rdquo; above.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#E8EDF4]/45 border-b border-[#E8EDF4] text-xs text-[#111827]/70">
                      <tr>
                        <th className="px-5 py-3.5 font-semibold">Project</th>
                        <th className="px-5 py-3.5 font-semibold">Category</th>
                        <th className="px-5 py-3.5 font-semibold">Status</th>
                        <th className="px-5 py-3.5 font-semibold text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EDF4]">
                      {projectsList.map((proj) => (
                        <tr key={proj.id} className="hover:bg-[#E8EDF4]/20">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-9 rounded-lg overflow-hidden bg-[#071B3B] shrink-0">
                                <SafeImage
                                  src={proj.thumbnailUrl}
                                  alt={proj.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <p className="font-semibold text-[#071B3B]">
                                  {proj.title}
                                </p>
                                <p className="text-xs text-[#111827]/55">
                                  {proj.isDemo ? 'Demo' : 'Client Project'}
                                  {proj.featured ? ' · Featured' : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-[#111827]/75">
                            {proj.category}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`text-xs font-semibold ${
                                proj.published ? 'text-[#168BFF]' : 'text-[#111827]/50'
                              }`}
                            >
                              {proj.published ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleProjectPublish(proj)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8EDF4] text-xs font-medium text-[#071B3B] hover:border-[#168BFF]"
                            >
                              {proj.published ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  Unpublish
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  Publish
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProject(proj)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#E8EDF4] text-xs font-medium text-[#071B3B] hover:border-[#168BFF]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(proj)}
                              className="inline-flex items-center px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50"
                              aria-label={`Delete ${proj.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CLIENT INQUIRIES */}
        {activeTab === 'inquiries' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-white border border-[#E8EDF4] w-fit">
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
              {/* List */}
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
                          : 'hover:bg-[#E8EDF4]/30'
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

              {/* Detail Panel */}
              <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E8EDF4] p-6">
                {!selectedInquiry ? (
                  <p className="text-sm text-[#111827]/60 py-10 text-center">
                    Select an inquiry to inspect full details, add private notes, or
                    contact the client directly.
                  </p>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8EDF4]">
                      <div>
                        <h2 className="text-lg font-bold text-[#071B3B]">
                          {selectedInquiry.fullName}
                        </h2>
                        <p className="text-xs text-[#111827]/65 mt-0.5">
                          {selectedInquiry.businessName || 'Independent Client'} ·{' '}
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

                    {selectedInquiry.attachmentUrl && (
                      <div className="flex items-center justify-between p-3 rounded-xl border border-[#E8EDF4] text-xs">
                        <span className="font-medium text-[#071B3B] truncate">
                          Attachment: {selectedInquiry.attachmentName || 'File'}
                        </span>
                        <a
                          href={selectedInquiry.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#168BFF] font-semibold hover:underline"
                        >
                          Open File
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}

                    {/* Quick Client Contact Links */}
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

                    {/* Status & Private Notes */}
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
                          placeholder="Internal follow-up notes, pricing quotes, call summaries..."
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

        {/* TAB 4: MEDIA LIBRARY */}
        {activeTab === 'media' && (
          <div className="space-y-6">
            {/* Upload Bar */}
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                  Asset Title
                </label>
                <input
                  type="text"
                  value={mediaTitle}
                  onChange={(e) => setMediaTitle(e.target.value)}
                  placeholder="e.g., Fintech Dashboard Hero"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                  Media Category
                </label>
                <select
                  value={mediaCategory}
                  onChange={(e) => setMediaCategory(e.target.value as MediaCategory)}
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

            {/* Category Filter */}
            <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white border border-[#E8EDF4] w-fit">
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

            {/* Grid */}
            {filteredMedia.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E8EDF4] p-10 text-center text-sm text-[#111827]/60">
                No uploaded media assets in this category yet. Upload images, logos,
                screenshots, or videos above.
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

        {/* TAB 5: WEBSITE CONTENT MANAGEMENT */}
        {activeTab === 'content' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white border border-[#E8EDF4] w-fit">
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
              <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 sm:p-8 space-y-5">
                <h2 className="text-lg font-bold text-[#071B3B]">
                  Homepage Hero, Introduction &amp; Statistics
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Hero Introductory Label
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.heroLabel}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroLabel: e.target.value })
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
                      setSettingsDraft({ ...settingsDraft, heroHeadline: e.target.value })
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

                <div className="pt-3 border-t border-[#E8EDF4] space-y-3">
                  <h3 className="text-sm font-bold text-[#071B3B]">
                    Editable Statistics Row
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                            placeholder="Value (e.g. 4 Years)"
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
                            placeholder="Label"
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
                          placeholder="Context description"
                          className="w-full px-3 py-2 rounded-lg border border-[#E8EDF4] text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E8EDF4] space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Introduction Headline
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.introHeadline}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          introHeadline: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#071B3B] mb-1">
                      Introduction Body
                    </label>
                    <textarea
                      rows={3}
                      value={settingsDraft.introBody}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, introBody: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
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
                  {savingSettings ? 'Saving...' : 'Save Live Website Changes'}
                </button>
              </div>
            )}

            {contentSubTab === 'about' && (
              <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 sm:p-8 space-y-5">
                <h2 className="text-lg font-bold text-[#071B3B]">
                  About Page Profile &amp; Portrait
                </h2>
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
                      setSettingsDraft({ ...settingsDraft, aboutBio: e.target.value })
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
                      rows={4}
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
                      rows={4}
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
                    Founder Portrait URL (Replaceable)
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
                      Upload New Portrait
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const up = await uploadFileToServer(file);
                            setSettingsDraft({
                              ...settingsDraft,
                              founderPortraitUrl: up.url,
                            });
                            setBannerMessage({
                              type: 'success',
                              text: 'Portrait uploaded. Click Save About Page to publish.',
                            });
                          } catch (err) {
                            setBannerMessage({
                              type: 'error',
                              text:
                                err instanceof Error
                                  ? err.message
                                  : 'Portrait upload failed.',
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
              <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 sm:p-8 space-y-6">
                <h2 className="text-lg font-bold text-[#071B3B]">
                  Edit Services Copy &amp; Positioning
                </h2>
                <div className="space-y-5">
                  {settingsDraft.services.map((svc, idx) => (
                    <div
                      key={svc.id}
                      className="p-5 rounded-xl border border-[#E8EDF4] space-y-3"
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
                        placeholder="Short description"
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
                        placeholder="Full description"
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
                  {savingSettings ? 'Saving...' : 'Save Services'}
                </button>
              </div>
            )}

            {contentSubTab === 'testimonials' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[#111827]/75">
                    Replace editable placeholders with verified client testimonials or
                    add new ones.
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
                    className="rounded-2xl bg-white border border-[#168BFF]/40 p-6 space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Client Name"
                        value={editingTestimonial.clientName}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            clientName: e.target.value,
                          })
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Role / Title"
                        value={editingTestimonial.role}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            role: e.target.value,
                          })
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Company"
                        value={editingTestimonial.company}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            company: e.target.value,
                          })
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                      />
                    </div>
                    <textarea
                      rows={3}
                      required
                      placeholder="Verified client quote..."
                      value={editingTestimonial.quote}
                      onChange={(e) =>
                        setEditingTestimonial({
                          ...editingTestimonial,
                          quote: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm"
                    />
                    <div className="flex flex-wrap items-center gap-5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={editingTestimonial.published}
                          onChange={(e) =>
                            setEditingTestimonial({
                              ...editingTestimonial,
                              published: e.target.checked,
                            })
                          }
                        />
                        Published
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={editingTestimonial.isPlaceholder}
                          onChange={(e) =>
                            setEditingTestimonial({
                              ...editingTestimonial,
                              isPlaceholder: e.target.checked,
                            })
                          }
                        />
                        Mark as Placeholder Slot
                      </label>
                    </div>
                    <div className="flex gap-3">
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-[#071B3B] text-white text-xs font-semibold"
                      >
                        Save Testimonial
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTestimonial(null)}
                        className="px-4 py-2 rounded-xl border border-[#E8EDF4] text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {testimonialsList.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl bg-white border border-[#E8EDF4] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#168BFF]">
                          {t.isPlaceholder ? 'Placeholder Slot' : 'Verified Review'}
                        </span>
                        <span className="text-[#111827]/60">
                          {t.published ? 'Published' : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-sm text-[#111827]/85">&ldquo;{t.quote}&rdquo;</p>
                      <p className="text-xs font-bold text-[#071B3B]">
                        {t.clientName} · {t.role}, {t.company}
                      </p>
                      <div className="flex gap-3 pt-2 border-t border-[#E8EDF4] text-xs">
                        <button
                          type="button"
                          onClick={() => setEditingTestimonial({ ...t })}
                          className="font-semibold text-[#071B3B] hover:text-[#168BFF]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTestimonial(t)}
                          className="font-semibold text-red-600 hover:underline"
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
              <div className="rounded-2xl bg-white border border-[#E8EDF4] p-6 sm:p-8 space-y-4">
                <h2 className="text-lg font-bold text-[#071B3B]">
                  Public Business Contact Information
                </h2>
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
                        setSettingsDraft({ ...settingsDraft, altPhone: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] text-sm font-mono"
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
                </div>
                <button
                  type="button"
                  onClick={handleSaveSiteSettings}
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                >
                  <Save className="w-4 h-4" />
                  {savingSettings ? 'Saving...' : 'Save Contact Info'}
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
