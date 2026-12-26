'use client';
import { Footer } from './Footer';
import { Nav } from './Nav';

// Frame for every inner page: navigation, content, footer.
// Pages that start with <PageHeader> handle their own side padding; `padded` adds it for plain content.
export default function Shell({ children, padded = false }) {
  return (
    <>
      <Nav />
      <main className="page">{padded ? <div className="wrap">{children}</div> : children}</main>
      <Footer />
    </>
  );
}
