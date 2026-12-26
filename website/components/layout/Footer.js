'use client';
import { useQuery } from '@tanstack/react-query';
import { CLINIC, mapUrl } from '@/lib/clinic';
import { store } from '@/lib/datastore';
import { allPhotos } from '@/lib/images';

export function Footer() {
  const { data: br = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const credits = allPhotos().filter((p) => p.credit);
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand">
            <div className="foot-word">Your Dentist</div>
            <p>Creating Beautiful Smiles Everyday</p>
          </div>
          <div className="foot-col">
            <h4>Explore</h4>
            <a href="/doctors">Doctors</a>
            <a href="/services">Services</a>
            <a href="/schedule">Schedule</a>
            <a href="/patient">Patient portal</a>
          </div>
          {br.map((b) => (
            <div className="foot-col" key={b.id}>
              <h4>{b.name}</h4>
              <p>{b.address}</p>
              <p>{b.phones.join(' · ')}</p>
              <a href={mapUrl(b.address)} target="_blank" rel="noreferrer">
                Open in maps
              </a>
            </div>
          ))}
          <div className="foot-col">
            <h4>Write to us</h4>
            <a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a>
            <p>{CLINIC.web}</p>
          </div>
        </div>
        <div className="foot-bottom">
          <span>
            © {new Date().getFullYear()} Your Dentist. Demo data is stored in this browser only.
          </span>
          {credits.length > 0 && (
            <span>
              Photography:{' '}
              {[...new Map(credits.map((c) => [c.credit.name, c.credit])).values()].map((c, i) => (
                <span key={c.name}>
                  {i ? ', ' : ''}
                  <a href={c.link} target="_blank" rel="noreferrer">
                    {c.name}
                  </a>
                </span>
              ))}{' '}
              on{' '}
              <a
                href="https://unsplash.com/?utm_source=your_dentist&utm_medium=referral"
                target="_blank"
                rel="noreferrer"
              >
                Unsplash
              </a>
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
