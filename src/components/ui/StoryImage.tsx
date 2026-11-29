import { useState, useEffect } from 'react';

interface StoryImageProps {
  src: string;
  alt: string;
  className?: string;
  /** Incrementing counter or truthy trigger that plays one soft pop bounce (never continuous). */
  popTrigger?: number;
  onClick?: () => void;
}

export function StoryImage({
  src,
  alt,
  className = 'w-48 h-48 mx-auto object-contain rounded-2xl',
  popTrigger = 0,
  onClick,
}: StoryImageProps) {
  const [popping, setPopping] = useState(false);

  const triggerPop = () => {
    setPopping(false);
    window.requestAnimationFrame(() => {
      setPopping(true);
    });
  };

  useEffect(() => {
    if (popTrigger > 0) {
      triggerPop();
    }
  }, [popTrigger]);

  return (
    <img
      src={src}
      alt={alt}
      loading="eager"
      decoding="async"
      onAnimationEnd={() => setPopping(false)}
      onClick={() => {
        triggerPop();
        onClick?.();
      }}
      className={`${className} bg-[#FAF9F6] select-none transition-transform ${
        popping ? 'animate-gentle-pop' : ''
      } ${onClick ? 'cursor-pointer' : ''}`}
    />
  );
}
