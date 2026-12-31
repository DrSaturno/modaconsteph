'use client';

import { useEffect } from 'react';

/** La palabra grande de cada pliego entra corrida a la derecha y, al bajar la página, se desliza hasta quedar alineada con el texto. */
export function Movimiento() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let pedido = 0;
    const mover = () => {
      pedido = 0;
      const alto = window.innerHeight, tope = window.innerWidth > 900 ? 8 : 6;
      document.querySelectorAll<HTMLElement>('.pl-w').forEach((w) => {
        const r = w.getBoundingClientRect();
        if (r.bottom < 0 || r.top > alto) return;
        // llega a su lugar a un cuarto de la pantalla; si ya se ve al abrir la página, arranca en su lugar
        const abierta = r.top + window.scrollY;
        const reposo = abierta < alto ? abierta : alto * 0.25;
        const k = Math.max(0, Math.min(1, (r.top - reposo) / (alto - reposo)));
        w.style.setProperty('--d', `${(k * tope).toFixed(2)}vw`);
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
