import React from 'react';
import { Mail, Phone, MessageSquare, ArrowUpRight, Lock } from 'lucide-react';
import { OFFICIAL_LOGO_URL } from '../data/defaults';
import { useApp } from '../context/AppContext';
import { PageRoute } from '../types/solmonix';

export const Footer: React.FC = () => {
  const { navigate, siteSettings, openProjectAssistant } = useApp();

  const whatsappDigits = siteSettings.whatsappNumber.replace(/\D/g, '');
  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    'Hello SOLMONIX TECHNOLOGY, I would like to discuss a digital project.'
  )}`;

  const navItems: { label: string; path: PageRoute }[] = [
    { label: 'Home', path: '/' },
    { label: 'About', path: '/about' },
    { label: 'Services', path: '/services' },
    { label: 'Projects', path: '/projects' },
    { label: 'Contact', path: '/contact' },
  ];

  return (
    <footer className="bg-[#071B3B] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-black flex items-center justify-center overflow-hidden border border-white/15 shrink-0">
                <img
                  src={OFFICIAL_LOGO_URL}
                  alt="SOLMONIX TECHNOLOGY Official Logo"
                  className="w-9 h-9 object-contain"
                  referrerPolicy="no-referrer"
                />
              </span>
              <div>
                <p className="text-base font-bold tracking-tight text-white">
                  SOLMONIX TECHNOLOGY
                </p>
                <p className="text-xs text-[#DCEEFF]/70">
                  Digital Solutions Specialist · Creative Designer
                </p>
              </div>
            </div>
            <p className="text-sm text-[#E8EDF4]/75 leading-relaxed max-w-md">
              Helping businesses, entrepreneurs, startups, and established brands transform ideas
              into exceptional digital experiences through creative design, modern web
              technologies, intelligent automation, and data-driven solutions.
            </p>
            <button
              type="button"
              onClick={() => openProjectAssistant()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#1274D9] transition-colors"
            >
              Start a Project
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Mirror */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-sm font-semibold text-white">Navigation</h3>
            <ul className="space-y-2.5">
              {navItems.map((item) => (
                <li key={item.path}>
                  <button
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="text-sm text-[#E8EDF4]/75 hover:text-white transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Contact */}
          <div className="md:col-span-4 space-y-4">
            <h3 className="text-sm font-semibold text-white">Direct Contact</h3>
            <div className="space-y-3 text-sm text-[#E8EDF4]/80">
              <a
                href={`mailto:${siteSettings.contactEmail}`}
                className="flex items-center gap-3 hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4 text-[#168BFF] shrink-0" />
                <span>{siteSettings.contactEmail}</span>
              </a>
              <a
                href={`tel:${siteSettings.primaryPhone.replace(/\s+/g, '')}`}
                className="flex items-center gap-3 hover:text-white transition-colors"
              >
                <Phone className="w-4 h-4 text-[#168BFF] shrink-0" />
                <span>{siteSettings.primaryPhone}</span>
              </a>
              {siteSettings.altPhone && (
                <a
                  href={`tel:${siteSettings.altPhone.replace(/\s+/g, '')}`}
                  className="flex items-center gap-3 hover:text-white transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#168BFF]/70 shrink-0" />
                  <span>{siteSettings.altPhone} (Alternative)</span>
                </a>
              )}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 hover:text-white transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-[#168BFF] shrink-0" />
                <span>WhatsApp: {siteSettings.whatsappNumber}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#E8EDF4]/60">
          <p>
            &copy; {new Date().getFullYear()} SOLMONIX TECHNOLOGY. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <span>Website Design · Development · Branding · AI Automation · Data · Video</span>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 bg-white/5 text-[#DCEEFF] hover:bg-[#168BFF] hover:text-white hover:border-[#168BFF] transition-colors font-medium"
              title="Open Private Admin Control Dashboard"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin Control Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
