import React, { useEffect, useRef, useState } from 'react';
import { SafeImage } from './SafeImage';

interface LiveWebsiteHeroFrameProps {
  liveUrl: string;
  fallbackImageUrl: string;
  title: string;
  className?: string;
}

const VIRTUAL_DESKTOP_WIDTH = 1440;
const VIRTUAL_HERO_HEIGHT = 855;

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const LiveWebsiteHeroFrame: React.FC<LiveWebsiteHeroFrameProps> = ({
  liveUrl,
  fallbackImageUrl,
  title,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const validUrl = Boolean(liveUrl) && isSafeHttpUrl(liveUrl.trim());

  useEffect(() => {
    setIframeLoaded(false);
  }, [liveUrl]);

  useEffect(() => {
    const container = containerRef.current;
    const iframe = iframeRef.current;
    if (!container || !iframe) return;

    const updateScale = () => {
      const width = container.clientWidth;
      if (width > 0) {
        const scale = width / VIRTUAL_DESKTOP_WIDTH;
        iframe.style.transform = `scale(${scale})`;
      }
    };

    updateScale();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateScale);
      observer.observe(container);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [validUrl]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-[#10243A] ${className}`}
    >
      <SafeImage
        src={fallbackImageUrl}
        alt={title}
        className="w-full h-full object-cover object-top"
        fallbackTitle={title}
      />

      {validUrl && (
        <iframe
          ref={iframeRef}
          src={liveUrl.trim()}
          title={`${title} — Hero Section Preview`}
          scrolling="no"
          loading="eager"
          onLoad={() => setIframeLoaded(true)}
          sandbox="allow-scripts allow-same-origin"
          tabIndex={-1}
          aria-hidden="true"
          className={`absolute top-0 left-0 w-[1440px] h-[855px] origin-top-left border-0 pointer-events-none select-none transition-opacity duration-300 ${
            iframeLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
