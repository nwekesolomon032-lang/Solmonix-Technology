import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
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

interface AppContextValue {
  currentPath: PageRoute;
  navigate: (path: PageRoute) => void;
  siteSettings: WebsiteSettings;
  projects: ProjectItem[];
  testimonials: TestimonialItem[];
  loadingPublicData: boolean;
  refreshPublicData: () => Promise<void>;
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
    clean === '/contact'
  ) {
    return clean;
  }
  if (clean.startsWith('/projects/')) {
    return '/projects';
  }
  return '/';
}

function getInitialRoute(): PageRoute {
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

  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [preselectedService, setPreselectedService] =
    useState<ServiceCategory | null>(null);
  const [activeCaseStudy, setActiveCaseStudy] = useState<ProjectItem | null>(
    null
  );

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
    const handlePopState = () => {
      setCurrentPath(getInitialRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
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

  return (
    <AppContext.Provider
      value={{
        currentPath,
        navigate,
        siteSettings,
        projects,
        testimonials,
        loadingPublicData,
        refreshPublicData,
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
