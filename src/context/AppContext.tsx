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
  fetchPublishedProjects,
  fetchPublishedTestimonials,
  fetchSiteSettings,
} from '../services/firestoreService';
import {
  PageRoute,
  ProjectItem,
  ServiceCategory,
  TestimonialItem,
  WebsiteSettings,
} from '../types/solmonix';

const ADMIN_EMAIL = 'solmonix.tech@gmail.com';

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

  // Server-issued HMAC Bearer token stored strictly in React memory (never localStorage)
  const [cmsToken, setCmsToken] = useState<string | null>(null);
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
  }, []);

  const lockCms = useCallback(() => {
    setCmsToken(null);
  }, []);

  const refreshPublicData = useCallback(async () => {
    setLoadingPublicData(true);
    try {
      const [settingsData, projectsData, testimonialsData] = await Promise.all([
        fetchSiteSettings(),
        fetchPublishedProjects(),
        fetchPublishedTestimonials(),
      ]);
      setSiteSettings(settingsData);
      setProjects(projectsData);
      setTestimonials(testimonialsData);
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
