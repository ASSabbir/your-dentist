// Path: app/layout.js
// Fonts are bundled with the app (no Google Fonts request).
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import '@fontsource-variable/manrope';
import '@/styles/globals.css';
import '@/styles/premium.css';
import '@/features/documents/documents.css';
import Providers from './providers';

export const metadata = { title: 'Your Dentist | Dashboard' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}