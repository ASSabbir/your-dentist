'use client';
import { Icon } from './Icon';
import { photoFor } from '@/lib/images';

// Demo only: stock photos stand in until the clinic sends real ones.
const SHOW_SAMPLES = process.env.NEXT_PUBLIC_SAMPLE_PHOTOS === 'on';

export function DoctorPhoto({ d, ratio = '4 / 5' }) {
  const initial = d.name.replace(/^(Dr\.|Professor|Asst\. Prof\.)\s*/g, '')[0];
  const sample = !d.photo && SHOW_SAMPLES ? photoFor(`doctor-${d.id}`) : null;
  const src = d.photo || (sample && `${sample.url}&auto=format&fit=crop&crop=faces&q=75&w=800&h=1000`);

  return src ? (
    <div className="dphoto" style={{ aspectRatio: ratio, position: 'relative' }}>
      <img src={src} alt={sample ? 'Sample photo' : d.name} loading="lazy" />
      {sample && (
        <span
          style={{
            position: 'absolute',
            left: 8,
            bottom: 8,
            padding: '2px 8px',
            borderRadius: 4,
            background: 'rgba(0,0,0,0.6)',
            color: '#fff',
            fontSize: 11,
          }}
        >
          Sample photo
        </span>
      )}
    </div>
  ) : (
    <div className="dphoto mono" style={{ aspectRatio: ratio }} role="img" aria-label={d.name}>
      <span>{initial}</span>
      <Icon n="tooth" size={120} />
    </div>
  );
}