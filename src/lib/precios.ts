import 'server-only';
import { query } from './db';

/**
 * Deja las fechas que todavía no empezaron sin precio propio, para que cobren el del curso.
 * Las reservas ya hechas no cambian: guardan el precio con el que se reservaron.
 */
export async function usarPrecioDelCurso(cursoId: string): Promise<number> {
  const r = await query(
    `update fechas set precio = null, precio_lista = null, precio_hasta = null, updated_at = now()
      where curso_id = $1 and inicio > now() and (precio is not null or precio_lista is not null or precio_hasta is not null) returning id`,
    [cursoId]);
  return r.length;
}
