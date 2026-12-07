import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const WhatsAppFloatingButton: React.FC = () => {
  const { siteSettings, currentPath } = useApp();

  if (currentPath === '/admin') return null;

  const digits = siteSettings.whatsappNumber.replace(/\D/g, '');
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    'Hello SOLMONIX TECHNOLOGY, I would like to discuss a digital project.'
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp with SOLMONIX TECHNOLOGY"
      className="group fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#071B3B] text-white border border-white/15 shadow-lg hover:bg-[#168BFF] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168BFF]"
    >
      <MessageCircle className="w-5 h-5 text-[#168BFF] shrink-0 group-hover:text-white transition-colors" />
      <span className="hidden sm:inline text-sm font-semibold whitespace-nowrap">
        WhatsApp
      </span>
    </a>
  );
};
