'use client';

import Link from 'next/link';
import { useRef } from 'react';

/** Menú del celular: ocupa todo el ancho, así que se cierra al elegir una sección. */
export function Menu({ links }: { links: string[][] }) {
  const caja = useRef<HTMLDetailsElement>(null);
  const cerrar = () => { if (caja.current) caja.current.open = false; };
  return (
    <details className="menu" ref={caja}>
      <summary aria-label="Abrir menú">Menú</summary>
      <div>{links.map(([h, t]) => <Link key={h} href={`/${h}`} onClick={cerrar}>{t}</Link>)}</div>
    </details>
  );
}
