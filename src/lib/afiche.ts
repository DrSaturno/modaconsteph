/*
 * El afiche de cada curso, según la referencia que mandó Steph (31/12/2026): arriba una palabra grande en un renglón ("Enero"),
 * en el medio la foto y abajo los datos. La foto se funde con el color del afiche arriba y abajo, donde van las letras.
 * Se arma solo con lo que hay cargado en el panel. Este archivo no depende del servidor: lo usan la web, el panel y la imagen para compartir.
 */
import { FOTOS } from './caratula';
import { partes } from './format';
import { anchoPalabra, palabraCurso } from './palabra';

export type ColorDef = {
  nombre: string;
  /** Color liso de arriba y de abajo, donde van las letras. */
  arriba: string; abajo: string;
  /** Color que toman los blancos de la foto. */
  tinte: string;
  palabra: string; texto: string;
  logo: 'claro' | 'vino';
};
/** Tomados de la referencia de Steph: son más vivos que la paleta de la web, y van solo en los afiches. */
export const COLORES_AFICHE = {
  vino: { nombre: 'Vino', arriba: '#51061B', abajo: '#50061D', tinte: '#C0708C', palabra: '#FED3E2', texto: '#FFFFFF', logo: 'claro' },
  nude: { nombre: 'Rosa viejo', arriba: '#D9A8B4', abajo: '#91525D', tinte: '#E8BFC9', palabra: '#5A0620', texto: '#FFFFFF', logo: 'claro' },
  fucsia: { nombre: 'Fucsia', arriba: '#8B0D33', abajo: '#93163F', tinte: '#F6AFC7', palabra: '#FFF0F5', texto: '#FFFFFF', logo: 'claro' },
  uva: { nombre: 'Uva', arriba: '#500D29', abajo: '#55102B', tinte: '#A84A70', palabra: '#FED3E4', texto: '#FFFFFF', logo: 'claro' },
  rosa: { nombre: 'Rosa', arriba: '#F3BBCA', abajo: '#E3A6B7', tinte: '#FBC8D7', palabra: '#5A0620', texto: '#3D0415', logo: 'vino' },
} as const satisfies Record<string, ColorDef>;
export type ColorAfiche = keyof typeof COLORES_AFICHE;
export const COLORES_ORDEN = Object.keys(COLORES_AFICHE) as ColorAfiche[];

/** Alto del afiche, tomando el ancho como 1 (en la referencia, 305 × 596). */
export const ALTO = 84 / 43;

/** Cómo se acomoda la foto adentro del afiche. */
export type Encaje = {
  /** Ancho dividido alto de la foto. 0 = no se sabe: se muestra centrada. */
  prop: number;
  /** Corrimiento desde el centro, en % del ancho del afiche. */
  x: number; y: number;
  /** 1 = cubre justo el afiche. */
  zoom: number;
  luz: number;
  /** Cuánto color toma la foto, de 0 a 1. */
  tinte: number;
  espejo: boolean;
};
export type AficheCfg = { palabra: string; linea: string; color: ColorAfiche | ''; encaje: Encaje | null };

const LIMITES = { x: [-90, 90], y: [-90, 90], zoom: [0.4, 2], luz: [0.7, 1.5], tinte: [0, 1], prop: [0.2, 5] } as const;
const NEUTRO: Encaje = { prop: 0, x: 0, y: 0, zoom: 1, luz: 1.1, tinte: 1, espejo: false };

/** Las fotos de la referencia de Steph: ya vienen con el tono y el encuadre del afiche. */
/** `foco`: qué altura de la foto (0 a 1) va al centro cuando el afiche llena el costado, para que lo importante quede debajo de la palabra. */
const PREPARADAS: Record<string, { color: ColorAfiche; encaje: Partial<Encaje>; foco: number }> = {
  'labiales-cerca': { color: 'vino', encaje: { tinte: 0, luz: 1 }, foco: 0.54 },
  espejito: { color: 'nude', encaje: { tinte: 0, luz: 1 }, foco: 0.55 },
  'paleta-enero': { color: 'fucsia', encaje: { tinte: 0, luz: 1 }, foco: 0.4 },
  'brochas-enero': { color: 'uva', encaje: { tinte: 0, luz: 1 }, foco: 0.42 },
  'pinceles-cerca': { color: 'rosa', encaje: { tinte: 0, luz: 1 }, foco: 0.39 },
};
/**
 * Lo que Steph definió en su referencia para los cursos que ya estaban cargados. Vale mientras no les toque el afiche en el panel:
 * al guardarlo, manda lo que haya elegido ahí.
 */
const REFERENCIA: Record<string, { foto?: string; palabra?: string; linea?: string }> = {
  labiales: { foto: 'labiales-cerca' },
  'cd208b58-cd68-4d51-af9a-2e6cbc67043c': { foto: 'espejito' },
  pinceles: { foto: 'pinceles-cerca' },
  '03dbb2aa-e07d-4592-951d-a0cc56396897': { foto: 'paleta-enero', palabra: 'Enero', linea: 'Mañana · 11 a 13 h' },
  '558ba649-985e-4e11-999f-85cac9f63c79': { foto: 'brochas-enero', palabra: 'Enero' },
};

/** Lo elegido para el afiche de un curso, con la foto que corresponde. */
export function leerAfiche(foto: string, raw: unknown): { foto: string; cfg: AficheCfg } {
  const cfg = normalizarAfiche(raw);
  const r = cfg.encaje ? undefined : REFERENCIA[foto];
  return { foto: r?.foto ?? foto, cfg: r ? { ...cfg, palabra: cfg.palabra || r.palabra || '', linea: cfg.linea || r.linea || '' } : cfg };
}

/** El acomodo con el que arranca una foto. */
export function encajeInicial(foto: string): Encaje {
  return { ...NEUTRO, prop: FOTOS.find((f) => f.id === foto)?.prop ?? 0, ...PREPARADAS[foto]?.encaje };
}
export const colorInicial = (foto: string, orden = 0): ColorAfiche => PREPARADAS[foto]?.color ?? COLORES_ORDEN[Math.abs(orden) % COLORES_ORDEN.length];

export function normalizarAfiche(raw: unknown): AficheCfg {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const e = (r.encaje && typeof r.encaje === 'object' ? r.encaje : null) as Record<string, unknown> | null;
  const n = (k: keyof typeof LIMITES) => {
    const v = e?.[k];
    return typeof v === 'number' && Number.isFinite(v) ? Math.min(LIMITES[k][1], Math.max(LIMITES[k][0], v)) : NEUTRO[k];
  };
  return {
    palabra: typeof r.palabra === 'string' ? r.palabra.trim().slice(0, 14) : '',
    linea: typeof r.linea === 'string' ? r.linea.trim().slice(0, 48) : '',
    color: typeof r.color === 'string' && Object.hasOwn(COLORES_AFICHE, r.color) ? (r.color as ColorAfiche) : '',
    encaje: e ? { prop: e.prop ? n('prop') : 0, x: n('x'), y: n('y'), zoom: n('zoom'), luz: n('luz'), tinte: n('tinte'), espejo: e.espejo === true } : null,
  };
}

/** Tamaño de la palabra, en % del ancho del afiche: entra siempre en un renglón. */
export const cuerpoAfiche = (palabra: string) => Math.round(Math.min(30.5, 86 / anchoPalabra(palabra)) * 10) / 10;

/* ---------- Los textos ---------- */

const NOMBRES = /^(steph|buenos|aires|belgrano|caba)$/i;
/** "Intensivo de Verano" → "Intensivo de verano"; "Maquillaje & Colorimetria" → "Maquillaje y colorimetría". */
function prolijo(t: string): string {
  return t.trim().replace(/\s*&\s*/g, ' y ').replace(/colorimetria/gi, 'colorimetría')
    .split(/\s+/).map((p, i) => (i && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+[,.]?$/.test(p) && !NOMBRES.test(p) ? p.toLowerCase() : p)).join(' ')
    .replace(/^(intensivo|curso|taller) (?=(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|verano|otoño|invierno|primavera)\b)/i, '$1 de ');
}
const horario = (h: string) => h.trim().replace(/:00\b/g, '').replace(/\s*(?:horas|hora|hs|h)\.?$/i, '') + ' h';
const duracionLarga = (d: string) => d.trim().replace(/^(\d+)\s*(?:hs|h)\.?$/i, (_, n) => `${n} ${n === '1' ? 'hora' : 'horas'}`);

export type Proxima = { inicio: string; hora: string; otrasClases: string };
type CursoAfiche = { nombre: string; tipo: string; kind: string; duracion: string; fechas?: readonly Proxima[] };

/** Los textos del afiche: arriba de la palabra, el título de abajo y la última línea. */
export function textosAfiche(c: CursoAfiche, linea = ''): { arriba: string; titulo: string; linea: string } {
  const p = c.nombre.split(/\s+[-–]\s+|\s*\/\s*/).filter(Boolean);
  const turno = p.slice(1).find((x) => /^turno\b/i.test(x));
  const bajada = p.slice(1).find((x) => x !== turno && !/lista de espera/i.test(x));
  const clase = c.nombre.match(/^(intensivo|taller|curso|capacitaci[oó]n|masterclass)\b/i)?.[1];
  const arriba = c.tipo === '1a1' ? 'Personalizada' : clase ?? (c.tipo === 'online' ? 'Online' : 'Presencial');
  const sinClase = prolijo(p[0] ?? c.nombre).replace(/^(sesión|taller|curso|capacitación|masterclass) (de |del )?/i, '');
  const titulo = bajada ? prolijo(bajada) : sinClase.charAt(0).toUpperCase() + sinClase.slice(1);
  const f = c.fechas?.[0];
  let auto: string;
  if (c.kind === 'consulta') auto = 'Entrevista inicial';
  else if (c.tipo === '1a1') auto = titulo.length > 30 ? '' : ['1 a 1', duracionLarga(c.duracion)].filter(Boolean).join(' · ');
  else if (turno) {
    const t = turno.replace(/^turno\s+/i, '').toLowerCase();
    auto = [t.charAt(0).toUpperCase() + t.slice(1), f?.hora ? horario(f.hora) : ''].filter(Boolean).join(' · ');
  } else if (f) {
    const d = partes(f.inicio);
    const varias = /^(intensivo|curso)\b/i.test(c.nombre) || /\d/.test(f.otrasClases);
    auto = varias ? `Desde el ${d.num} de ${d.mesLargo}` : `${d.diaLargo} ${d.num} de ${d.mesLargo}`;
  } else auto = [c.tipo === 'online' ? 'Online en vivo' : 'Presencial', duracionLarga(c.duracion)].filter(Boolean).join(' · ');
  return { arriba, titulo: titulo.replace(/ y (\S+)$/, ' y\u00a0$1'), linea: linea || auto }; // "y colorimetría" no se separa
}

/* ---------- Todo junto ---------- */

export type AficheProps = { foto: string; color: ColorAfiche; encaje: Encaje; palabra: string; arriba: string; titulo: string; linea: string };

export function propsAfiche(c: CursoAfiche & { orden?: number; caratula: { foto: string; afiche?: unknown } }): AficheProps {
  const { foto, cfg } = leerAfiche(c.caratula.foto, c.caratula.afiche);
  return {
    foto, color: cfg.color || colorInicial(foto, c.orden), encaje: cfg.encaje ?? encajeInicial(foto),
    palabra: cfg.palabra || palabraCurso(c as Parameters<typeof palabraCurso>[0]),
    ...textosAfiche(c, cfg.linea),
  };
}

export type Pieza = { izq: number; arr: number; ancho: number; alto: number; dx: boolean; dy: boolean };
/**
 * Dónde va la foto adentro del afiche en % de cada lado. Si al correrla queda un borde vacío,
 * se completa con la misma foto espejada: en los fondos lisos no se nota.
 */
export function piezasFoto(e: Encaje): Pieza[] {
  const H = ALTO;
  const alto = Math.max(H, 1 / e.prop) * e.zoom;
  const ancho = alto * e.prop;
  const izq = (1 - ancho) / 2 + e.x / 100;
  const arr = (H - alto) / 2 + e.y / 100;
  const cols = [0, ...(izq > 0.001 ? [-1] : []), ...(izq + ancho < 0.999 ? [1] : [])];
  const filas = [0, ...(arr > 0.001 ? [-1] : []), ...(arr + alto < H - 0.001 ? [1] : [])];
  const junta = 0.995; // las copias se pisan apenas con la foto: si no, se ve una línea en la unión
  return filas.flatMap((f) => cols.map((c) => ({
    izq: (izq + c * ancho * junta) * 100, arr: ((arr + f * alto * junta) / H) * 100, ancho: ancho * 100, alto: (alto / H) * 100,
    dx: (c !== 0) !== e.espejo, dy: f !== 0,
  })));
}

/**
 * Lo mismo cuando el afiche llena una caja de cualquier forma (el costado de la web): qué punto de la foto queda en el centro (0 a 1).
 * Ahí la foto cubre siempre toda la caja, así que nunca se achica más que eso.
 */
export function centroFoto(e: Encaje, foto: string): { x: number; y: number; zoom: number } {
  const alto = Math.max(ALTO, 1 / e.prop) * e.zoom;
  const r = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
  return { x: r(0.5 - e.x / 100 / (alto * e.prop)), y: r((PREPARADAS[foto]?.foco ?? 0.5) - e.y / 100 / alto), zoom: Math.max(1, e.zoom) };
}
