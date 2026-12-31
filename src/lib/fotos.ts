import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { FOTOS, esFotoSubida } from './caratula';
import { query } from './db';

/* Fotos que Steph sube para sus cursos. Llegan ya achicadas desde el navegador y se guardan en la base:
 * son pocas y livianas, y así no hace falta otra cuenta ni otro servicio. */

export type FotoSubida = { id: string; nombre: string };
const MAXIMO = 900_000;

export const listarFotos = () => query<FotoSubida>(`select id, nombre from fotos order by created_at desc`);

export async function guardarFoto(datos: Buffer, nombre: string): Promise<{ foto: FotoSubida } | { error: string }> {
  if (datos.length < 4 || datos[0] !== 0xff || datos[1] !== 0xd8 || datos[2] !== 0xff) return { error: 'Ese archivo no es una foto que pueda usar. Probá con otra.' };
  if (datos.length > MAXIMO) return { error: 'La foto pesa demasiado. Probá con otra.' };
  const r = await query<FotoSubida>(`insert into fotos (nombre, datos) values ($1, decode($2, 'base64')) returning id, nombre`,
    [nombre.trim().slice(0, 60) || 'Foto', datos.toString('base64')]);
  return { foto: r[0] };
}

/** Borra una foto solo si ningún curso la usa. Devuelve los cursos que la usan. */
export async function borrarFotoSubida(id: string): Promise<string[]> {
  if (!esFotoSubida(id)) return [];
  const usan = await query<{ nombre: string }>(`select nombre from cursos where caratula->>'foto' = $1 order by nombre`, [id]);
  if (!usan.length) await query(`delete from fotos where id = $1`, [id]);
  return usan.map((c) => c.nombre);
}

/** El JPG de una foto, de la galería o subida. null = no existe. */
export async function leerFoto(foto: string): Promise<Buffer | null> {
  if (esFotoSubida(foto)) {
    const r = await query<{ b: string }>(`select encode(datos, 'base64') as b from fotos where id = $1`, [foto]);
    return r[0] ? Buffer.from(r[0].b, 'base64') : null;
  }
  if (!FOTOS.some((f) => f.id === foto)) return null;
  return readFile(path.join(process.cwd(), 'public', 'img', 'revista', `${foto}.jpg`)).catch(() => null);
}
