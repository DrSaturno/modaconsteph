import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/ajustes';
import { getSlugs } from '@/lib/catalogo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    ...(await getSlugs()).map((s) => ({ url: `${base}/cursos/${s}`, changeFrequency: 'daily' as const, priority: 0.8 })),
    ...['politica-de-cambios', 'privacidad', 'cookies'].map((p) => ({ url: `${base}/${p}`, changeFrequency: 'yearly' as const, priority: 0.2 })),
  ];
}
