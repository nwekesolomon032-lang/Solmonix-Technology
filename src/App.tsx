import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import { ProjectCaseStudyModal } from './components/ProjectCaseStudyModal';
import { ProjectAssistantModal } from './components/ProjectAssistantModal';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ContactPage } from './pages/ContactPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const AppShell: React.FC = () => {
  const { currentPath, activeCaseStudy, closeCaseStudy } = useApp();

  if (currentPath === '/admin') {
    return <AdminDashboardPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111827]">
      <Navbar />
      <main className="flex-1">
        {currentPath === '/' && <HomePage />}
        {currentPath === '/about' && <AboutPage />}
        {currentPath === '/services' && <ServicesPage />}
        {currentPath === '/projects' && <ProjectsPage />}
        {currentPath === '/contact' && <ContactPage />}
      </main>
      <Footer />
      <WhatsAppFloatingButton />
      <ProjectCaseStudyModal project={activeCaseStudy} onClose={closeCaseStudy} />
      <ProjectAssistantModal />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
