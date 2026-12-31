import type { CSSProperties, ReactNode } from 'react';
import { cuerpoPalabra } from '@/lib/palabra';

/**
 * Una doble página de la revista: mitad foto (o color), mitad texto, con una palabra grande arriba del texto,
 * alineada con él (nunca sobre la foto). Es decorativa: los lectores de pantalla leen el título que va en el texto.
 */
export function Pliego({ id, lado, palabra, foto, encima, clase = '', children }: {
  id?: string; /** De qué lado va la foto en la compu (en el celular siempre va arriba). */ lado: 'izq' | 'der';
  palabra: string; foto?: ReactNode; /** Lo que va apoyado sobre la foto. */ encima?: ReactNode; clase?: string; children: ReactNode;
}) {
  const t = cuerpoPalabra(palabra);
  return (
    <section id={id} className={`pl pl-${lado} ${clase}`} style={{ '--fs-compu': `${t.compu}vw`, '--fs-celu': `${t.celu}vw` } as CSSProperties}>
      <div className="pl-foto">{foto}</div>
      {encima}
      <div className="pl-tx"><div className="pl-w" aria-hidden="true">{palabra}</div>{children}</div>
    </section>
  );
}
