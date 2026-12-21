import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackTitle || 'Erth Club image'}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#083562] to-[#03172e] text-sky-100/80 p-4 text-center ${className}`}
      >
        <ImageOff className="w-6 h-6 text-[#38bdf8]/80" />
        {(fallbackTitle || alt) && (
          <span className="text-xs font-medium line-clamp-2">{fallbackTitle || alt}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
};
