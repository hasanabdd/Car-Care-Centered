import React, { useState, useEffect } from 'react';
import { getDiceBearUrl } from '../../utils/avatar';

interface CenterImageProps {
  src?: string;
  alt: string;
  centerId?: string;
  centerName?: string;
  showGradient?: boolean;
  gradientStyle?: string;
  className?: string; // Container classes (defaults to aspect-[4/3])
  imgClassName?: string; // Image transition classes
  children?: React.ReactNode;
}

/**
 * Drop-in center image renderer that wraps the image in a uniform aspect ratio container.
 * Features: DiceBear fallback, loading shimmers, explicit background gradient overlays,
 * and unified CSS image filters (brightness/saturate logic).
 */
export function CenterImage({
  src,
  alt,
  centerId,
  centerName,
  showGradient = false,
  gradientStyle = 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.2) 40%, transparent 100%)',
  className = 'aspect-[4/3] relative w-full overflow-hidden',
  imgClassName = '',
  children,
}: CenterImageProps) {
  // Always fall back to a branded DiceBear avatar if the image is missing or broken.
  const fallbackIndicator = centerName || centerId || 'Car Center';
  const diceBearFallback = getDiceBearUrl(fallbackIndicator);

  const effectiveSrc = centerId === 'dipmaster' ? '/images/centers/dipmaster-logo.png' : src;
  const [currentSrc, setCurrentSrc] = useState(effectiveSrc || diceBearFallback);
  // If we have no source image, we're showing the fallback immediately - so we consider it "loaded"
  const [loaded, setLoaded] = useState(!effectiveSrc);

  const handleError = () => {
    // If the primary image fails (e.g. 404), swap to the DiceBear fallback
    if (currentSrc !== diceBearFallback) {
      setCurrentSrc(diceBearFallback);
      setLoaded(false); // Retrigger the onLoad handler for the new fallback SVG
    }
  };

  return (
    <div className={className}>
      {/* Loading shimmer skeleton (visible while image resolves) */}
      {!loaded && (
        <div className="absolute inset-0 bg-[#EAE4D8] animate-pulse" />
      )}

      <img
        key={currentSrc}
        src={currentSrc}
        alt={alt}
        className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 brightness-[0.95] saturate-[0.85] group-hover:brightness-100 group-hover:saturate-[1.0] ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
        onLoad={() => setLoaded(true)}
        onError={handleError}
        referrerPolicy="no-referrer"
      />

      {/* Unified Gradient Overlay */}
      {showGradient && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: gradientStyle }}
        />
      )}

      {/* Render overlay children (e.g. Floating action buttons, badges) */}
      {children}
    </div>
  );
}
