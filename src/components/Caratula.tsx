import Image from 'next/image';
import { useId, type CSSProperties } from 'react';
import { PALETAS, posicionFoto, urlFoto, type CaratulaProps, type Paleta } from '@/lib/caratula';
import { Escena, coloresEscena } from './caratula-objetos';
import './caratula.css';

/** Variables de color de una paleta: las usan los textos; la ilustración recibe los mismos colores por dentro. */
export function coloresCaratula(paleta: Paleta): CSSProperties {
  const p = PALETAS[paleta] ?? PALETAS.ciruela;
  return {
    '--cv-fondo': p.fondo, '--cv-fondo2': p.fondo2, '--cv-tinta': p.tinta, '--cv-tinta2': p.tinta2, '--cv-linea': p.linea, '--cv-luz': p.chispa,
  } as CSSProperties;
}

/**
 * Carátula de un curso. Es decorativa: el nombre del curso ya está en el título de la página o de la tarjeta,
 * así que los lectores de pantalla la saltean. Desde el estilo "escenario" la imagen va sin texto: el título y el detalle
 * (`titulo`, `detalle`, `luces`) solo se usan en la imagen que se ve al compartir el link.
 */
export function Caratula({ motivo, paleta, foto, encuadre, className, sizes = '(max-width: 640px) 100vw, 480px', prioridad }: CaratulaProps & {
  className?: string; sizes?: string; /** Está a la vista apenas abre la página: se carga primero. */ prioridad?: boolean;
}) {
  const uid = useId().replace(/\W/g, '');
  const P = PALETAS[paleta] ?? PALETAS.ciruela;
  if (foto) {
    return (
      <div className={`cv cv-foto${className ? ` ${className}` : ''}`} aria-hidden="true">
        <Image src={urlFoto(foto)} alt="" fill sizes={sizes} style={{ objectFit: 'cover', objectPosition: posicionFoto(encuadre) }} loading={prioridad ? 'eager' : 'lazy'} fetchPriority={prioridad ? 'high' : undefined} />
      </div>
    );
  }
  return (
    <div className={`cv${className ? ` ${className}` : ''}`} style={coloresCaratula(paleta)} aria-hidden="true">
      <svg className="cv-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" focusable="false">
        <Escena uid={uid} motivo={motivo} C={coloresEscena(P)} />
      </svg>
    </div>
  );
}

/** La ilustración sola, para elegirla en el panel. */
export function MiniMotivo({ motivo, paleta }: Pick<CaratulaProps, 'motivo' | 'paleta'>) {
  const uid = useId().replace(/\W/g, '');
  const P = PALETAS[paleta] ?? PALETAS.ciruela;
  return (
    <svg viewBox="70 30 260 240" preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true" className="cv-mini">
      <Escena uid={uid} motivo={motivo} C={coloresEscena(P)} />
    </svg>
  );
}
