export default function robots() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdentistbd.com';
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/patient'] },
    sitemap: base + '/sitemap.xml',
  };
}
