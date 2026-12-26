'use client';
import { Icon } from '@/components/Icon';
import { photoFor } from '@/lib/images';

// A framed photo. Until an image exists (or if it fails to load) a designed gradient is shown instead.
// `slot` is a key from lib/imageSlots.js. Sizes: sent to Unsplash's resizer, so pages stay light.
export function Photo({ slot, alt = '', className = '', ratio, priority = false, width = 1200 }) {
  const p = photoFor(slot);
  const src = (w) => `${p.url}${p.url.includes('?') ? '&' : '?'}auto=format&fit=crop&q=72&w=${w}`;
  return (
    <div className={`photo ${className}`} style={ratio ? { aspectRatio: ratio } : undefined}>
      <span className="photo-mark">
        <Icon n="tooth" size={140} />
      </span>
      {p && (
        <img
          src={src(width)}
          srcSet={`${src(Math.round(width / 2))} ${Math.round(width / 2)}w, ${src(width)} ${width}w, ${src(width * 2)} ${width * 2}w`}
          sizes="(max-width: 700px) 100vw, 50vw"
          alt={alt || p.alt || ''}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={(e) => e.currentTarget.remove()}
        />
      )}
    </div>
  );
}
