/* La palabra gigante de cada sección ("Enero", "Cursos"…): cuál va y de qué tamaño, para que entre siempre entera. */
import type { Curso } from './tipos';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Ancho aproximado de una palabra en Poppins Bold con las letras juntas, medido en cuerpos (em). */
export function anchoPalabra(t: string): number {
  let a = 0;
  for (const ch of t) a += (/[iíl1.]/.test(ch) ? 0.29 : /[jrtf]/.test(ch) ? 0.42 : /[sczv]/.test(ch) ? 0.58 : /[mMwW]/.test(ch) ? 0.98 : /[A-ZÁÉÍÓÚÑ]/.test(ch) ? 0.72 : 0.67) - 0.055;
  return a;
}

/** Tamaño de la palabra en compu y en celular, en % del ancho de la pantalla: entra en la columna del texto, con lugar para moverse. */
export function cuerpoPalabra(t: string): { compu: number; celu: number } {
  const a = anchoPalabra(t);
  const r = (n: number) => Math.round(n * 10) / 10;
  return { compu: r(Math.min(10.5, 36 / a)), celu: r(Math.min(24, 82 / a)) };
}

const MESES_Y_ESTACIONES = /(verano|otoño|invierno|primavera|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/i;

/** La palabra de la página de un curso, sacada de su nombre: Steph no tiene que cargar nada más. */
export function palabraCurso(c: Pick<Curso, 'nombre' | 'kind'>): string {
  if (c.kind === 'regalo') return 'Regalá';
  const epoca = c.nombre.match(MESES_Y_ESTACIONES);
  if (epoca) return cap(epoca[1].toLowerCase());
  if (/imagen/i.test(c.nombre)) return 'Imagen';
  if (/^sesi[oó]n/i.test(c.nombre)) return 'Sesión';
  if (/^taller/i.test(c.nombre)) return 'Taller';
  if (/color/i.test(c.nombre)) return 'Color';
  const primera = c.nombre.trim().split(/[\s,/-]+/)[0] ?? '';
  return primera.length > 2 && primera.length <= 9 ? cap(primera.toLowerCase()) : 'Curso';
}

/** El nombre del curso sin guiones ni barras al principio de un renglón. */
export const nombreProlijo = (n: string) => n.replace(/ ([-–/&]) /g, '\u00a0$1 ');
