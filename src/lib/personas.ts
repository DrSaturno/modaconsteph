/* Quién es quién en el historial. No hay una ficha aparte por persona: se arma con sus reservas, vengan de la web o cargadas a mano.
 * Sin dependencias de servidor. */
import { numeroWhatsApp } from './admin-form';

export const ORIGENES: Record<string, string> = { web: 'Web', whatsapp: 'WhatsApp', instagram: 'Instagram', persona: 'En persona', otro: 'Otro' };
export const METODOS: Record<string, string> = { mp: 'Mercado Pago', transferencia: 'Transferencia', efectivo: 'Efectivo', exterior: 'Exterior', otro: 'Otro medio' };

export type Contacto = { nombre: string; email: string; tel: string };

export const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
const claveEmail = (e: string) => e.trim().toLowerCase();
const claveTel = (t: string) => (t.replace(/\D/g, '').length < 8 ? '' : numeroWhatsApp(t).slice(-10));
const sinContacto = (p: Contacto) => !claveEmail(p.email) && !claveTel(p.tel);

/** "Cami Rossi" y "Camila Rossi" sí; "Ana Paz" y "Ana Pérez" no (dos hermanas pueden compartir teléfono). */
function nombresCompatibles(a: string, b: string): boolean {
  const [corto, largo] = [normalizar(a).split(' '), normalizar(b).split(' ')].sort((x, y) => x.length - y.length);
  return corto.every((x) => largo.some((y) => x.startsWith(y) || y.startsWith(x)));
}

const compartenContacto = (a: Contacto, b: Contacto) =>
  (!!claveEmail(a.email) && claveEmail(a.email) === claveEmail(b.email)) || (!!claveTel(a.tel) && claveTel(a.tel) === claveTel(b.tel));

export function mismaPersona(a: Contacto, b: Contacto): boolean {
  if (compartenContacto(a, b)) return nombresCompatibles(a.nombre, b.nombre);
  return (sinContacto(a) || sinContacto(b)) && normalizar(a.nombre) === normalizar(b.nombre);
}

/** Junta las filas de cada persona. Quien se cargó solo con el nombre se suma a su homónima si hay una sola. */
export function agruparPersonas<T extends Contacto>(filas: T[]): T[][] {
  const grupos: T[][] = [];
  for (const f of filas.filter((x) => !sinContacto(x))) {
    const suyos = grupos.filter((g) => g.some((x) => mismaPersona(x, f)));
    if (!suyos.length) { grupos.push([f]); continue; }
    const [primero, ...resto] = suyos;
    primero.push(f);
    for (const g of resto) { primero.push(...g); grupos.splice(grupos.indexOf(g), 1); }
  }
  const conContacto = [...grupos];
  const sueltas = new Map<string, T[]>();
  for (const f of filas.filter(sinContacto)) {
    const n = normalizar(f.nombre);
    const homonimas = conContacto.filter((g) => g.some((x) => normalizar(x.nombre) === n));
    if (homonimas.length === 1) homonimas[0].push(f);
    else sueltas.set(n, [...(sueltas.get(n) ?? []), f]);
  }
  return [...grupos, ...sueltas.values()];
}

/** Los datos más completos de la persona: el nombre más largo y el primer contacto que haya (las filas vienen de la más nueva a la más vieja). */
export function datosPersona(g: Contacto[]): Contacto {
  return {
    nombre: g.reduce((m, x) => (x.nombre.length > m.length ? x.nombre : m), ''),
    email: g.find((x) => x.email)?.email ?? '',
    tel: g.find((x) => x.tel)?.tel ?? '',
  };
}

export function estadoPago(r: { monto_total: number; monto_pagado: number }): ['good' | 'warn' | 'bad' | 'neutral', string] {
  if (!r.monto_total && !r.monto_pagado) return ['neutral', 'Sin importe'];
  if (r.monto_pagado >= r.monto_total) return ['good', 'Pagó el total'];
  return r.monto_pagado > 0 ? ['warn', 'Dejó seña'] : ['bad', 'Falta el pago'];
}
