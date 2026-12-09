import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Layers } from 'lucide-react';
import { db } from '../lib/firebase';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState(src);
  const [triedFirestore, setTriedFirestore] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setResolvedSrc(src);
    setTriedFirestore(false);
    setFailed(false);
  }, [src]);

  const handleImageError = async () => {
    if (!triedFirestore && resolvedSrc.startsWith('/api/media-asset/')) {
      setTriedFirestore(true);
      const assetId = resolvedSrc.slice('/api/media-asset/'.length).split('?')[0].trim();
      if (/^[a-zA-Z0-9_-]{1,128}$/.test(assetId)) {
        try {
          const snap = await getDoc(doc(db, 'media_assets', assetId));
          if (snap.exists()) {
            const dataUrl = snap.data()?.dataUrl;
            if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
              setResolvedSrc(dataUrl);
              return;
            }
          }
        } catch {
          // Fall through to gradient fallback
        }
      }
    }
    setFailed(true);
  };

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#071B3B] via-[#0E2B5C] to-[#111827] text-white p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Layers className="w-8 h-8 text-[#168BFF] mb-2" />
        <span className="text-sm font-semibold text-[#E8EDF4] max-w-xs">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleImageError}
      className={className}
    />
  );
};
