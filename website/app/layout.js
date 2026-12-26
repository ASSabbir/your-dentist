// Fonts are bundled with the site (no Google Fonts request): Cormorant Garamond for headings, Manrope for text.
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource-variable/manrope';
import '@/styles/theme.css';
import '@/styles/globals.css';
import Providers from './providers';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdentistbd.com';
export const metadata = {
  metadataBase: new URL(SITE),
  title: 'Your Dentist — Creating Beautiful Smiles Everyday',
  description: 'Dental care in Banani and Dhanmondi, Dhaka. Book online with specialist dentists.',
  openGraph: {
    title: 'Your Dentist',
    description: 'Dental care in Banani and Dhanmondi, Dhaka.',
    type: 'website',
  },
};
const LD = {
  '@context': 'https://schema.org',
  '@type': 'Dentist',
  name: 'Your Dentist',
  url: SITE,
  email: 'mabsurchoudhury@yahoo.com',
  slogan: 'Creating Beautiful Smiles Everyday',
  department: [
    {
      '@type': 'Dentist',
      name: 'Your Dentist Banani',
      telephone: '+8801601770865',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'House #93, Road #4, Block #B, Flat #5B, Banani',
        addressLocality: 'Dhaka',
        addressCountry: 'BD',
      },
    },
    {
      '@type': 'Dentist',
      name: 'Your Dentist Dhanmondi',
      telephone: '+8801556318055',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'House #39A, Road #8, Dhanmondi',
        addressLocality: 'Dhaka',
        addressCountry: 'BD',
      },
    },
  ],
};
export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* lets scroll reveals start hidden without a flash; removed again if scripts fail to start */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('gsap');setTimeout(function(){document.documentElement.classList.remove('gsap')},5000)",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(LD) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
