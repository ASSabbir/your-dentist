export default function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdentistbd.com'; // doctor/branch detail URLs are data-driven; the backend sitemap should list them
  return [
    '',
    '/doctors',
    '/branches',
    '/branches/banani',
    '/branches/dhanmondi',
    '/services',
    '/schedule',
    '/contact',
    '/login',
    '/register',
  ].map((p) => ({ url: base + p, lastModified: new Date() }));
}
