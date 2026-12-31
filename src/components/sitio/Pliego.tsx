import type { CSSProperties, ReactNode } from 'react';
import { cuerpoPalabra } from '@/lib/palabra';

/**
 * Una doble página de la revista: mitad foto (o color), mitad texto, y una palabra gigante que cruza de un lado al otro.
 * La palabra va por encima de la foto, entera y de un solo color. Es decorativa: los lectores de pantalla leen el título que va en el texto.
 */
export function Pliego({ id, lado, palabra, foto, encima, clase = '', children }: {
  id?: string; /** De qué lado va la foto en la compu (en el celular siempre va arriba). */ lado: 'izq' | 'der';
  palabra: string; foto?: ReactNode; /** Lo que va apoyado sobre la foto. */ encima?: ReactNode; clase?: string; children: ReactNode;
}) {
  const t = cuerpoPalabra(palabra);
  const w = <div className="pl-w" aria-hidden="true">{palabra}</div>;
  return (
    <section id={id} className={`pl pl-${lado} ${clase}`} style={{ '--fs-compu': `${t.compu}vw`, '--fs-celu': `${t.celu}vw`, '--cola': /[gjpqy]/.test(palabra) ? 1 : 0 } as CSSProperties}>
      <div className="pl-foto">{foto}</div>
      {w}
      {encima}
      <div className="pl-tx">{children}</div>
    </section>
  );
}
