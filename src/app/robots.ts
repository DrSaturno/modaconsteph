import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/ajustes';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/reserva/'] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
