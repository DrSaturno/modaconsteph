'use client';

import { useEffect } from 'react';

/** Mueve apenas la palabra gigante de cada pliego mientras se baja la página, así cruza el borde de la foto y cambia de color. */
export function Movimiento() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let pedido = 0;
    const mover = () => {
      pedido = 0;
      const tope = window.innerWidth > 900 ? 8 : 3;
      document.querySelectorAll<HTMLElement>('.pl').forEach((s) => {
        const r = s.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        const k = Math.max(0, Math.min(1, r.top / window.innerHeight));
        s.style.setProperty('--d', `${(k * tope).toFixed(2)}vw`);
      });
    };
    const alBajar = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
    mover();
    window.addEventListener('scroll', alBajar, { passive: true });
    window.addEventListener('resize', alBajar);
    return () => { cancelAnimationFrame(pedido); window.removeEventListener('scroll', alBajar); window.removeEventListener('resize', alBajar); };
  }, []);
  return null;
}
