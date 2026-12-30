'use client';

import Image from 'next/image';
import { useState, useTransition, type ChangeEvent } from 'react';
import { ENCUADRES, FOTOS, esFotoSubida, urlFoto, type Encuadre } from '@/lib/caratula';
import type { FotoSubida } from '@/lib/fotos';
import { borrarFoto, subirFoto } from '../../actions';

const LADO = 1600; // de sobra para la pantalla más grande
const PESO = 850_000;

/** Achica la foto en el navegador (una del celular pesa varios megas) y le saca los datos ocultos, como la ubicación. */
async function achicar(archivo: File): Promise<Blob | null> {
  const img = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => null);
  if (!img) return null;
  const escala = Math.min(1, LADO / Math.max(img.width, img.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(img.width * escala);
  lienzo.height = Math.round(img.height * escala);
  const g = lienzo.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#fff'; // un PNG transparente no queda negro
  g.fillRect(0, 0, lienzo.width, lienzo.height);
  g.drawImage(img, 0, 0, lienzo.width, lienzo.height);
  img.close();
  for (const calidad of [0.86, 0.75, 0.6, 0.45]) {
    const b = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, 'image/jpeg', calidad));
    if (b && b.size <= PESO) return b;
  }
  return null;
}

/** La imagen del curso: una foto de la galería, una propia o la ilustración. */
export function ElegirFoto({ foto, encuadre, subidas, onFoto, onEncuadre, dibujo }: {
  foto: string; encuadre: Encuadre; subidas: FotoSubida[]; onFoto: (f: string) => void; onEncuadre: (e: Encuadre) => void; dibujo: React.ReactNode;
}) {
  const [propias, setPropias] = useState(subidas);
  const [aviso, setAviso] = useState<{ mal?: boolean; texto: string } | null>(null);
  const [trabajando, empezar] = useTransition();

  function subir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    setAviso(null);
    empezar(async () => {
      const chica = await achicar(archivo);
      if (!chica) { setAviso({ mal: true, texto: 'No pude abrir esa foto. Si es de un iPhone, subila desde el mismo teléfono o mandátela por WhatsApp y usá esa copia.' }); return; }
      const f = new FormData();
      f.set('foto', chica, 'foto.jpg');
      f.set('nombre', archivo.name.replace(/\.[^.]+$/, ''));
      const r = await subirFoto(f).catch(() => ({ error: 'No se pudo subir. Revisá la conexión y probá de nuevo.' }));
      if ('error' in r) { setAviso({ mal: true, texto: r.error }); return; }
      setPropias((p) => [r.foto, ...p]);
      onFoto(r.foto.id);
      setAviso({ texto: 'Foto subida y elegida. Guardá el curso para que se vea en la web.' });
    });
  }

  function borrar() {
    setAviso(null);
    empezar(async () => {
      const r = await borrarFoto(foto).catch(() => ({ error: 'No se pudo borrar. Probá de nuevo.' }));
      if (r.error) { setAviso({ mal: true, texto: r.error }); return; }
      setPropias((p) => p.filter((x) => x.id !== foto));
      onFoto('');
      setAviso({ texto: 'Foto borrada.' });
    });
  }

  const opcion = (id: string, nombre: string) => (
    <label className="opt" key={id || 'dibujo'}>
      <input type="radio" name="caratula_foto" value={id} checked={foto === id} onChange={() => { onFoto(id); setAviso(null); }} />
      <span className="opt-img opt-foto">{id ? <Image src={urlFoto(id)} alt="" fill sizes="140px" /> : dibujo}</span>
      <span className="opt-t">{nombre}</span>
    </label>
  );

  return (
    <div className="f">
      <span id="lbl-foto" className="lbl">Imagen</span>
      <div className="opts" role="radiogroup" aria-labelledby="lbl-foto">
        {propias.map((p) => opcion(p.id, p.nombre))}
        {FOTOS.map((p) => opcion(p.id, p.nombre))}
        {opcion('', 'Dibujo')}
      </div>
      <div className="foto-acc">
        <label className="btn sec sm">
          {trabajando ? 'Un momento…' : 'Subir una foto mía'}
          <input type="file" accept="image/*" onChange={subir} disabled={trabajando} />
        </label>
        {esFotoSubida(foto) && <button type="button" className="btn sec sm" onClick={borrar} disabled={trabajando}>Borrar esta foto</button>}
      </div>
      {aviso && <p className={`msg ${aviso.mal ? 'err' : 'ok'}`} role={aviso.mal ? 'alert' : 'status'}>{aviso.texto}</p>}
      {foto && (
        <div className="f" style={{ marginTop: 14 }}>
          <label htmlFor="caratula_encuadre">Si hay que recortarla, mostrar</label>
          <select id="caratula_encuadre" name="caratula_encuadre" value={encuadre} onChange={(e) => onEncuadre(e.target.value as Encuadre)}>
            {ENCUADRES.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        </div>
      )}
      <small>Si subís fotos con alumnas, pediles permiso antes. Conviene que la foto sea luminosa y se vea de cerca.</small>
    </div>
  );
}
