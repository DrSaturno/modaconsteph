'use client';

import { COLORES_AFICHE, COLORES_ORDEN, encajeInicial, type ColorAfiche, type Encaje } from '@/lib/afiche';

const PERILLAS = [
  { k: 'x', nombre: 'Mover a los lados', min: -90, max: 90, paso: 1 },
  { k: 'y', nombre: 'Mover arriba o abajo', min: -90, max: 90, paso: 1 },
  { k: 'zoom', nombre: 'Acercar', min: 0.4, max: 2, paso: 0.02 },
  { k: 'luz', nombre: 'Luz', min: 0.7, max: 1.5, paso: 0.02 },
  { k: 'tinte', nombre: 'Color sobre la foto', min: 0, max: 1, paso: 0.05 },
] as const;

/** Color del afiche y cómo se acomoda la foto. Lo que se toca se ve al instante en la muestra. */
export function AjustarAfiche({ foto, color, encaje, onColor, onEncaje }: {
  foto: string; color: ColorAfiche; encaje: Encaje; onColor: (c: ColorAfiche) => void; onEncaje: (e: Encaje) => void;
}) {
  return (
    <>
      <div className="f">
        <span id="lbl-afc" className="lbl">Color del afiche</span>
        <div className="opts" role="radiogroup" aria-labelledby="lbl-afc">
          {COLORES_ORDEN.map((id) => {
            const c = COLORES_AFICHE[id];
            return (
              <label className="opt" key={id}>
                <input type="radio" name="afiche_color" value={id} checked={color === id} onChange={() => onColor(id)} />
                <span className="opt-af" style={{ background: `linear-gradient(${c.arriba} 45%,${c.tinte})`, color: c.palabra }}>Aa</span>
                <span className="opt-t">{c.nombre}</span>
              </label>
            );
          })}
        </div>
      </div>
      <div className="f">
        <span className="lbl">Acomodar la foto</span>
        <div className="perillas">
          {PERILLAS.map((p) => (
            <label key={p.k}>
              <span>{p.nombre}</span>
              <input type="range" min={p.min} max={p.max} step={p.paso} value={encaje[p.k]} onChange={(e) => onEncaje({ ...encaje, [p.k]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
        <div className="foto-acc">
          <button type="button" className="btn sec sm" aria-pressed={encaje.espejo} onClick={() => onEncaje({ ...encaje, espejo: !encaje.espejo })}>Dar vuelta la foto</button>
          <button type="button" className="btn sec sm" onClick={() => onEncaje({ ...encajeInicial(foto), prop: encaje.prop })}>Volver a como estaba</button>
        </div>
        <small>La palabra va arriba y los datos abajo: conviene que lo importante de la foto quede en el medio.</small>
      </div>
    </>
  );
}
