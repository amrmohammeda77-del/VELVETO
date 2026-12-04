import { Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface LuxuryImageProps {
  src?: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function LuxuryImage({ src, alt, className = '', loading = 'lazy' }: LuxuryImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(() => Boolean(src && src.startsWith('data:')));
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    if (!src) {
      setLoaded(false);
      return;
    }
    if (src.startsWith('data:')) {
      setLoaded(true);
      return;
    }
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E5EDF7] to-[#D4E1F0] dark:from-[#131A28] dark:to-[#0A0E17] text-[#2E5278] dark:text-[#C8DCF0] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-6 h-6 mb-2 opacity-70" />
        <span className="font-display text-xs tracking-wide line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <>
      {!loaded && (
        <span
          aria-hidden="true"
          className="skeleton-shimmer pointer-events-none absolute inset-0 bg-[#E7EEF6] dark:bg-[#131A28]"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </>
  );
}
