import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  DEFAULT_PROJECTS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS,
} from '../data/defaults';
import {
  fetchPublicCmsState,
  fetchPublishedProjects,
  fetchPublishedTestimonials,
  fetchSiteSettings,
  readLocalCmsCache,
  verifyCmsSessionToken,
} from '../services/firestoreService';
import {
  PageRoute,
  ProjectItem,
  ServiceCategory,
  TestimonialItem,
  WebsiteSettings,
} from '../types/solmonix';

const ADMIN_EMAIL = 'solmonix.tech@gmail.com';
const CMS_SESSION_STORAGE_KEY = 'solmonix_cms_session_token';

interface AppContextValue {
  currentPath: PageRoute;
  navigate: (path: PageRoute) => void;
  siteSettings: WebsiteSettings;
  setSiteSettings: React.Dispatch<React.SetStateAction<WebsiteSettings>>;
  projects: ProjectItem[];
  setProjects: React.Dispatch<React.SetStateAction<ProjectItem[]>>;
  testimonials: TestimonialItem[];
  setTestimonials: React.Dispatch<React.SetStateAction<TestimonialItem[]>>;
  loadingPublicData: boolean;
  refreshPublicData: () => Promise<void>;
  authUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  cmsToken: string | null;
  cmsEnvManaged: boolean;
  setCmsSession: (token: string | null, envManaged?: boolean) => void;
  lockCms: () => void;
  assistantOpen: boolean;
  preselectedService: ServiceCategory | null;
  openProjectAssistant: (service?: ServiceCategory) => void;
  closeProjectAssistant: () => void;
  activeCaseStudy: ProjectItem | null;
  openCaseStudy: (project: ProjectItem) => void;
  closeCaseStudy: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function parseRoute(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (
    clean === '/' ||
    clean === '/about' ||
    clean === '/services' ||
    clean === '/projects' ||
    clean === '/contact' ||
    clean === '/admin'
  ) {
    return clean;
  }
  if (clean.startsWith('/projects/')) {
    return '/projects';
  }
  return '/';
}

function getInitialRoute(): PageRoute {
  if (window.location.hash === '#/admin') return '/admin';
  return parseRoute(window.location.pathname);
}

function readStoredCmsToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(CMS_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentPath, setCurrentPath] = useState<PageRoute>(getInitialRoute);
  const [siteSettings, setSiteSettings] = useState<WebsiteSettings>(
    DEFAULT_SITE_SETTINGS
  );
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [testimonials, setTestimonials] =
    useState<TestimonialItem[]>(DEFAULT_TESTIMONIALS);
  const [loadingPublicData, setLoadingPublicData] = useState<boolean>(true);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const [cmsToken, setCmsToken] = useState<string | null>(readStoredCmsToken);
  const [cmsEnvManaged, setCmsEnvManaged] = useState<boolean>(false);

  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [preselectedService, setPreselectedService] =
    useState<ServiceCategory | null>(null);
  const [activeCaseStudy, setActiveCaseStudy] = useState<ProjectItem | null>(
    null
  );

  const setCmsSession = useCallback((token: string | null, envManaged = false) => {
    setCmsToken(token);
    setCmsEnvManaged(envManaged);
    if (typeof window !== 'undefined') {
      try {
        if (token) {
          window.sessionStorage.setItem(CMS_SESSION_STORAGE_KEY, token);
        } else {
          window.sessionStorage.removeItem(CMS_SESSION_STORAGE_KEY);
        }
      } catch {
        // Ignore sessionStorage restriction
      }
    }
  }, []);

  const lockCms = useCallback(() => {
    setCmsSession(null, false);
  }, [setCmsSession]);

  // Verify any restored per-tab CMS token with the server on mount
  useEffect(() => {
    const existing = readStoredCmsToken();
    if (!existing) return;
    verifyCmsSessionToken(existing).then((res) => {
      if (!res.authenticated) {
        setCmsSession(null, false);
      }
    });
  }, [setCmsSession]);

  const refreshPublicData = useCallback(async () => {
    setLoadingPublicData(true);
    try {
      const [cmsPublic, settingsData, projectsData, testimonialsData] =
        await Promise.all([
          fetchPublicCmsState(),
          fetchSiteSettings(),
          fetchPublishedProjects(),
          fetchPublishedTestimonials(),
        ]);

      const localCache = readLocalCmsCache();

      const resolvedSettings =
        cmsPublic?.hasSettings && cmsPublic.siteSettings
          ? ({ ...DEFAULT_SITE_SETTINGS, ...cmsPublic.siteSettings } as WebsiteSettings)
          : localCache.siteSettings
            ? ({ ...DEFAULT_SITE_SETTINGS, ...localCache.siteSettings } as WebsiteSettings)
            : settingsData;

      const resolvedProjects =
        cmsPublic?.hasProjects
          ? cmsPublic.projects
          : localCache.projects
            ? localCache.projects.filter((p) => p.published)
            : projectsData;

      const resolvedTestimonials =
        cmsPublic?.hasTestimonials
          ? cmsPublic.testimonials
          : localCache.testimonials
            ? localCache.testimonials.filter((t) => t.published)
            : testimonialsData;

      setSiteSettings(resolvedSettings);
      setProjects(resolvedProjects);
      setTestimonials(resolvedTestimonials);
    } finally {
      setLoadingPublicData(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(getInitialRoute());
    };
    const handleKeyShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        window.history.pushState({}, '', '/admin');
        setCurrentPath('/admin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    window.addEventListener('keydown', handleKeyShortcut);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
      window.removeEventListener('keydown', handleKeyShortcut);
    };
  }, []);

  const navigate = useCallback((path: PageRoute) => {
    if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openProjectAssistant = useCallback((service?: ServiceCategory) => {
    setPreselectedService(service ?? null);
    setAssistantOpen(true);
  }, []);

  const closeProjectAssistant = useCallback(() => {
    setAssistantOpen(false);
  }, []);

  const openCaseStudy = useCallback((project: ProjectItem) => {
    setActiveCaseStudy(project);
  }, []);

  const closeCaseStudy = useCallback(() => {
    setActiveCaseStudy(null);
  }, []);

  const isAdmin = Boolean(
    authUser &&
      authUser.emailVerified &&
      authUser.email?.toLowerCase() === ADMIN_EMAIL
  );

  return (
    <AppContext.Provider
      value={{
        currentPath,
        navigate,
        siteSettings,
        setSiteSettings,
        projects,
        setProjects,
        testimonials,
        setTestimonials,
        loadingPublicData,
        refreshPublicData,
        authUser,
        authReady,
        isAdmin,
        cmsToken,
        cmsEnvManaged,
        setCmsSession,
        lockCms,
        assistantOpen,
        preselectedService,
        openProjectAssistant,
        closeProjectAssistant,
        activeCaseStudy,
        openCaseStudy,
        closeCaseStudy,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
