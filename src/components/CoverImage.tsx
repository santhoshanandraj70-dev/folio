import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface CoverImageProps {
  src: string;
  alt: string;
  title?: string;
  category?: string;
  className?: string;
}

export function CoverImage({
  src,
  alt,
  title,
  category,
  className = '',
}: CoverImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col justify-between bg-[#EFECE5] border border-stone-200 p-6 text-stone-800 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex items-center justify-between text-xs text-stone-500">
          <span>{category || 'Editorial Plate'}</span>
          <BookOpen className="w-4 h-4 text-stone-400" aria-hidden="true" />
        </div>
        {title ? (
          <p className="font-serif text-lg leading-snug text-stone-800 line-clamp-2 mt-4">
            {title}
          </p>
        ) : null}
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
