import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'No encontramos esa página' };

export default function NoEncontrada() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#FAF6F7', color: '#2B2B2B', fontFamily: 'var(--font-body), sans-serif', textAlign: 'center' }}>
      <div style={{ maxWidth: 460 }}>
        <h1 style={{ margin: '0 0 12px', fontSize: 32, lineHeight: 1.2 }}>No encontramos esa página</h1>
        <p style={{ margin: '0 0 24px', lineHeight: 1.6 }}>Puede que el curso ya haya terminado o que el link esté incompleto. Las fechas abiertas están en la portada.</p>
        <Link href="/" style={{ display: 'inline-block', padding: '14px 28px', borderRadius: 999, background: '#2B2B2B', color: '#FAF6F7', fontWeight: 600, textDecoration: 'none' }}>Ver cursos y fechas</Link>
      </div>
    </main>
  );
}
