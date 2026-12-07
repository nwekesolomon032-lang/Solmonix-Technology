import React, { useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { OFFICIAL_LOGO_URL } from '../data/defaults';
import { useApp } from '../context/AppContext';
import { PageRoute } from '../types/solmonix';

const NAV_LINKS: { label: string; path: PageRoute }[] = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Services', path: '/services' },
  { label: 'Projects', path: '/projects' },
  { label: 'Contact', path: '/contact' },
];

export const Navbar: React.FC = () => {
  const { currentPath, navigate, openProjectAssistant } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (path: PageRoute) => {
    navigate(path);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E8EDF4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Lockup (Official Logo + Wordmark) */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#168BFF] rounded-lg"
          aria-label="SOLMONIX TECHNOLOGY Home"
        >
          <span className="w-9 h-9 rounded-lg bg-black flex items-center justify-center overflow-hidden shrink-0 border border-[#071B3B]/15">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="SOLMONIX TECHNOLOGY Official Logo"
              className="w-8 h-8 object-contain"
              referrerPolicy="no-referrer"
            />
          </span>
          <span className="text-[15px] sm:text-base font-bold tracking-tight text-[#071B3B] whitespace-nowrap shrink-0">
            SOLMONIX TECHNOLOGY
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_LINKS.map((item) => {
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#168BFF] ${
                  active
                    ? 'text-[#071B3B] font-semibold'
                    : 'text-[#111827]/70 hover:text-[#071B3B]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-px h-0.5 bg-[#168BFF]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => openProjectAssistant()}
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168BFF]"
          >
            Start a Project
            <ArrowUpRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E8EDF4] text-[#071B3B] hover:bg-[#E8EDF4]/50 transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E8EDF4] bg-white px-4 py-4 space-y-1">
          {NAV_LINKS.map((item) => {
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#DCEEFF]/60 text-[#071B3B] font-semibold'
                    : 'text-[#111827] hover:bg-[#E8EDF4]/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openProjectAssistant();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors"
            >
              Start a Project
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
