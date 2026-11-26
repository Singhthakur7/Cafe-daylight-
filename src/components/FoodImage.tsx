import { useState } from 'react';

interface FoodImageProps {
  src: string;
  alt: string;
  fallbackEmoji: string;
  fallbackGradient: string;
  className?: string;
}

export function FoodImage({
  src,
  alt,
  fallbackEmoji,
  fallbackGradient,
  className = 'w-24 h-24 rounded-2xl',
}: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`${className} bg-gradient-to-br ${fallbackGradient} flex flex-col items-center justify-center select-none overflow-hidden shrink-0 border border-black/5`}
        role="img"
        aria-label={alt}
      >
        <span className="text-3xl leading-none" aria-hidden="true">
          {fallbackEmoji}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${className} bg-gradient-to-br ${fallbackGradient} overflow-hidden shrink-0 relative`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
