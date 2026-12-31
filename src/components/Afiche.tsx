import Image from 'next/image';
import type { CSSProperties } from 'react';
import { COLORES_AFICHE, centroFoto, cuerpoAfiche, piezasFoto, type AficheProps } from '@/lib/afiche';
import { urlFoto } from '@/lib/caratula';
import './afiche.css';

/**
 * El afiche de un curso (se achica o agranda entero). Es decorativo: el nombre y los datos ya están escritos al lado,
 * así que los lectores de pantalla lo saltean. `lleno` ocupa toda la caja que lo contiene, tenga la forma que tenga. `mini` deja solo la palabra: en una miniatura el resto no se lee.
 */
export function Afiche({ foto, color, encaje, palabra, arriba, titulo, linea, mini, lleno, prioridad, sizes = '420px', className = '' }: AficheProps & {
  mini?: boolean; lleno?: boolean; /** Está a la vista apenas abre la página: se carga primero. */ prioridad?: boolean; sizes?: string; className?: string;
}) {
  const c = COLORES_AFICHE[color];
  const img = (transform?: string) => (
    <Image src={urlFoto(foto)} alt="" fill sizes={sizes} style={{ objectFit: 'cover', transform }} loading={prioridad ? 'eager' : 'lazy'} fetchPriority={prioridad ? 'high' : undefined} />
  );
  const colores = {
    '--af-arriba': c.arriba, '--af-abajo': c.abajo, '--af-tinte': c.tinte, '--af-fuerza': encaje.tinte, '--af-luz': encaje.luz,
    '--af-palabra': c.palabra, '--af-texto': c.texto, '--af-cuerpo': cuerpoAfiche(palabra),
  } as CSSProperties;
  const centro = lleno && encaje.prop ? centroFoto(encaje, foto) : null;
  return (
    <div className={`af${lleno ? ' af-lleno' : ''} ${className}`} style={colores} aria-hidden="true">
      <div className="af-foto">
        {centro ? (
          <div className="af-cubre" style={{ '--prop': encaje.prop, '--cx': centro.x, '--cy': centro.y, '--zoom': centro.zoom } as CSSProperties}>
            {img(encaje.espejo ? 'scaleX(-1)' : undefined)}
          </div>
        ) : encaje.prop ? piezasFoto(encaje).map((p, i) => (
          <div key={i} className="af-pieza" style={{ left: `${p.izq}%`, top: `${p.arr}%`, width: `${p.ancho}%`, height: `${p.alto}%` }}>
            {img(p.dx || p.dy ? `scale(${p.dx ? -1 : 1},${p.dy ? -1 : 1})` : undefined)}
          </div>
        )) : img(encaje.espejo ? 'scaleX(-1)' : undefined)}
      </div>
      <div className="af-w">{!mini && <span>{arriba}</span>}<b>{palabra}</b></div>
      {!mini && (
        <>
          <div className="af-t"><span>{titulo}</span>{linea && <span>{linea}</span>}</div>
          <Image className="af-logo" src={`/img/logo-${c.logo}.png`} alt="" width={800} height={570} sizes="120px" />
        </>
      )}
    </div>
  );
}
