'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Las fotos de los cursos, una encima de la otra: se ve la del curso que se está mirando en la lista de al lado. */
export function FotosCursos({ children }: { children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const seccion = caja.current?.closest('section');
    if (!seccion) return;
    const ver = (e: Event) => {
      const i = (e.target as Element).closest<HTMLElement>('[data-curso]')?.dataset.curso;
      if (i === undefined) return;
      Array.from(caja.current?.children ?? []).forEach((f, n) => f.classList.toggle('on', n === Number(i)));
    };
    seccion.addEventListener('pointerover', ver);
    seccion.addEventListener('focusin', ver);
    return () => { seccion.removeEventListener('pointerover', ver); seccion.removeEventListener('focusin', ver); };
  }, []);
  return <div className="cu-fotos" ref={caja}>{children}</div>;
}
