'use client';

import { useState } from 'react';

/**
 * Botón para pasar el link de un curso. En el celular abre el menú de compartir del teléfono (WhatsApp, Instagram…);
 * en la compu copia el link. Si el navegador no deja copiar, muestra el link para copiarlo a mano.
 */
export function CopiarLink({ url, titulo, className = 'btn ghost sm', etiqueta = 'Compartir este curso' }: { url: string; titulo?: string; className?: string; etiqueta?: string }) {
  const [estado, setEstado] = useState<'' | 'ok' | 'manual'>('');
  async function compartir() {
    const movil = typeof navigator !== 'undefined' && /Android|iPhone|iPad/i.test(navigator.userAgent);
    if (movil && navigator.share) {
      try {
        await navigator.share({ title: titulo, url });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return; // la persona cerró el menú
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setEstado('ok');
      setTimeout(() => setEstado(''), 2200);
    } catch {
      setEstado('manual');
    }
  }
  return (
    <span style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
      <button type="button" className={className} onClick={compartir}>{estado === 'ok' ? 'Link copiado' : etiqueta}</button>
      {estado === 'manual' && <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Link del curso" style={{ minWidth: 260, font: 'inherit', fontSize: 13, padding: '6px 10px' }} />}
    </span>
  );
}
