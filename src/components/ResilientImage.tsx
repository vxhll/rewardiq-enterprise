import React, { useState } from 'react';
import { Gift } from 'lucide-react';
import { getInitials } from '../utils/format';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackType?: 'avatar' | 'reward';
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackType = 'avatar',
  fallbackLabel,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    if (fallbackType === 'avatar') {
      return (
        <div
          aria-label={alt}
          className={`flex items-center justify-center bg-light-primary-container text-light-on-primary-container font-semibold select-none ${className}`}
        >
          {getInitials(fallbackLabel ?? alt)}
        </div>
      );
    }

    return (
      <div
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-light-primary-container via-light-surface-container-low to-light-secondary-container text-light-on-primary-container p-4 text-center ${className}`}
      >
        <Gift className="w-8 h-8 text-light-primary" aria-hidden="true" />
        <span className="text-xs font-medium text-light-on-surface-variant line-clamp-2">
          {fallbackLabel ?? alt}
        </span>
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
    />
  );
}
