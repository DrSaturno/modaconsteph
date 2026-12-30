import 'server-only';
import { query, tx, type Row } from './db';
import { esEmail, ymdAR } from './format';
import { horaDeInicio, instanteAR, slugify } from './admin-form';
import { enviarAhora, programarConfirmada } from './mail/cola';
import { agruparPersonas, mismaPersona, normalizar, type Contacto } from './personas';
import { generarCodigo } from './codigo';

/* Alumnas que Steph vende por fuera de la web. Se guardan como una reserva confirmada más: ocupan lugar en la fecha,
 * reciben los mismos mails (si Steph quiere) y aparecen en el historial junto a las de la web. */

export type AlumnaManual = {
  /** '' = un curso que no está en la lista: se crea oculto con `cursoNuevo` */
  cursoId: string; cursoNuevo: string;
  /** '' = una fecha que no está cargada: `dia` (2026-12-12) y `horario` */
  fechaId: string; dia: string; horario: string;
  nombre: string; email: string; tel: string;
  origen: string; metodo: string;
  precio: number | null; pago: 'total' | 'sena' | 'nada'; sena: number | null;
  notas: string; aunqueCompleta: boolean; avisar: boolean;
};
export type ResultadoCarga = { ok: true; id: string; mail: 'enviado' | 'fallo' | null } | { ok: false; error: string };

export async function cargarAlumna(d: AlumnaManual): Promise<ResultadoCarga> {
  const mal = (error: string) => ({ ok: false as const, error });
  if (d.nombre.length < 3) return mal('Escribí el nombre y apellido.');
  if (d.email && !esEmail(d.email)) return mal('Revisá el email: tiene que ser como nombre@correo.com. Si no lo tenés, dejalo vacío.');
  if (d.tel && d.tel.replace(/\D/g, '').length < 8) return mal('Revisá el WhatsApp: tiene que tener código de área. Si no lo tenés, dejalo vacío.');
  if (!d.cursoId && d.cursoNuevo.length < 3) return mal('Elegí el curso o escribí el nombre.');
  const total = d.precio ?? 0;
  if (d.pago === 'sena' && (!d.sena || !total || d.sena >= total)) return mal('Para una seña, completá el precio y cuánto pagó (menos que el total).');
  const pagado = d.pago === 'total' ? total : d.pago === 'sena' ? d.sena! : 0;
  if (d.pago === 'nada' && !total) return mal('Si todavía no pagó, completá el precio: así queda anotado cuánto falta.');

  const r = await tx<{ error: string } | { id: string; ids: string[] }>(async (q) => {
    // el curso
    let curso = d.cursoId
      ? (await q(`select id, kind, precio from cursos where id = $1 and kind <> 'regalo'`, [d.cursoId]))[0]
      : (await q(`select id, kind, nombre from cursos where kind <> 'regalo'`)).find((c) => normalizar(c.nombre) === normalizar(d.cursoNuevo));
    if (d.cursoId && !curso) return { error: 'No encontré ese curso.' };

    // la fecha: si ya hay una de ese curso ese día, se usa esa
    const hh = horaDeInicio(d.horario);
    const inicio = d.fechaId ? null : instanteAR(d.dia, hh ?? '12:00');
    if (!d.fechaId && !inicio) return { error: 'Elegí qué día se dio el curso.' };
    if (inicio && inicio > new Date() && !hh) return { error: 'Escribí el horario, por ejemplo 11:00 a 13:30.' };
    if (!curso) {
      const base = slugify(d.cursoNuevo);
      const n = (await q(`select 1 from cursos where slug = $1 or slug like $2`, [base, `${base}-%`])).length;
      curso = (await q(
        `insert into cursos (slug, nombre, corto, tipo, kind, activo, orden) values ($1,$2,$2,'presencial','fecha',false,(select coalesce(max(orden), 0)::int + 1 from cursos)) returning id, kind`,
        [n ? `${base}-${n + 1}` : base, d.cursoNuevo.slice(0, 120)]))[0];
    }
    let fecha: Row | undefined;
    if (d.fechaId) {
      fecha = (await q(`select * from fechas where id = $1 and curso_id = $2 for update`, [d.fechaId, curso.id]))[0];
      if (!fecha) return { error: 'No encontré esa fecha. Actualizá la página y probá de nuevo.' };
    } else {
      const delDia = (await q(`select * from fechas where curso_id = $1 for update`, [curso.id])).filter((f) => ymdAR(f.inicio) === d.dia);
      fecha = delDia.find((f) => hh && horaDeInicio(f.hora) === hh) ?? (hh && delDia.some((f) => f.hora) ? undefined : delDia[0]);
      // la fecha nueva queda cerrada: no se publica en la web
      fecha ??= (await q(
        `insert into fechas (curso_id, inicio, hora, cupo, estado) values ($1,$2,$3,$4,'cerrada') returning *`,
        [curso.id, inicio!.toISOString(), d.horario.slice(0, 60), curso.kind === 'fecha' ? 4 : 1]))[0];
    }
    const futura = new Date(fecha.inicio) > new Date();

    const anotadas = await q(`select nombre, email, tel, estado, vence_en from reservas where fecha_id = $1 and estado in ('confirmada','pendiente','espera')`, [fecha.id]);
    const ya = anotadas.find((x) => mismaPersona(x as Row & Contacto, d));
    if (ya) {
      return { error: ya.estado === 'confirmada' ? `${ya.nombre} ya está anotada en esa fecha.`
        : ya.estado === 'pendiente' ? `${ya.nombre} ya reservó esa fecha por la web y falta el pago. Entrá a Reservas y tocá "Marcar pago recibido": así no queda dos veces.`
          : `${ya.nombre} está en la lista de espera de esa fecha. Cancelá ese pedido en Reservas y volvé a cargarla acá.` };
    }
    if (futura && d.fechaId && !d.aunqueCompleta) {
      const tomados = anotadas.filter((x) => x.estado === 'confirmada' || (x.estado === 'pendiente' && x.vence_en && new Date(x.vence_en) > new Date())).length;
      if (tomados >= fecha.cupo) return { error: 'Esa fecha está completa. Si igual la querés sumar, marcá "Sumarla aunque no queden lugares".' };
    }

    // en cursos que ya pasaron, la fecha de la venta es la del curso: así no infla lo cobrado este mes
    const creada = futura ? new Date() : new Date(fecha.inicio);
    const id = (await q<{ id: string }>(
      `insert into reservas (codigo, curso_id, fecha_id, nombre, email, tel, estado, modo, metodo, monto_total, monto_a_pagar, monto_pagado, notas, origen, created_at)
       values ($1,$2,$3,$4,$5,$6,'confirmada',$7,$8,$9,$10,$11,$12,$13,$14) returning id`,
      [generarCodigo(), curso.id, fecha.id, d.nombre, d.email, d.tel, d.pago === 'sena' ? 'sena' : 'total', d.metodo, total,
       d.pago === 'sena' ? pagado : total, pagado, d.notas, d.origen, creada.toISOString()]))[0].id;
    const ids = d.avisar && d.email && futura
      ? await programarConfirmada(q, { id, email: d.email, kind: curso.kind, inicio: new Date(fecha.inicio), fin: fecha.fin ? new Date(fecha.fin) : null, regalo: null, avisarSteph: false })
      : [];
    return { id, ids };
  });
  if ('error' in r) return mal(r.error);
  if (!r.ids.length) return { ok: true, id: r.id, mail: null };
  await enviarAhora(r.ids);
  const m = (await query(`select estado from mails where id = $1`, [r.ids[0]]))[0];
  return { ok: true, id: r.id, mail: m?.estado === 'enviado' ? 'enviado' : 'fallo' };
}

export type FilaHistorial = Row & Contacto & {
  id: string; fecha_id: string | null; curso_id: string; estado: string; monto_total: number; monto_pagado: number; metodo: string; origen: string;
  curso: string; corto: string; inicio: Date | string | null; fin: Date | string | null; hora: string | null; otras_clases: string | null;
};

/** Todas las reservas de cursos (sin gift cards: quien compra un regalo no es quien cursa), de la más nueva a la más vieja. */
export const leerHistorial = () => query<FilaHistorial>(
  `select r.id, r.codigo, r.curso_id, r.fecha_id, r.nombre, r.email, r.tel, r.estado, r.modo, r.metodo, r.monto_total, r.monto_pagado, r.notas, r.origen, r.created_at,
          c.nombre as curso, c.corto, f.inicio, f.fin, f.hora, f.otras_clases
     from reservas r join cursos c on c.id = r.curso_id left join fechas f on f.id = r.fecha_id
    where c.kind <> 'regalo' order by coalesce(f.inicio, r.created_at) desc, r.created_at desc`);

/** Todas las reservas de la persona a la que pertenece esta reserva. */
export async function reservasDePersona(reservaId: string): Promise<FilaHistorial[] | null> {
  return agruparPersonas(await leerHistorial()).find((g) => g.some((r) => r.id === reservaId)) ?? null;
}

/** Corrige nombre y contacto en todas las reservas de la persona, y en los mails que todavía no le salieron. */
export async function corregirPersona(reservaId: string, d: Contacto): Promise<string | null> {
  if (d.nombre.length < 3) return 'Escribí el nombre y apellido.';
  if (d.email && !esEmail(d.email)) return 'Revisá el email: tiene que ser como nombre@correo.com.';
  if (d.tel && d.tel.replace(/\D/g, '').length < 8) return 'Revisá el WhatsApp: tiene que tener código de área.';
  const g = await reservasDePersona(reservaId);
  if (!g) return 'No encontré a esa persona.';
  const ids = g.map((r) => r.id);
  await tx(async (q) => {
    await q(`update reservas set nombre = $2, email = $3, tel = $4, updated_at = now() where id = any($1::uuid[])`, [ids, d.nombre, d.email, d.tel]);
    if (d.email) await q(`update mails set para = $2 where reserva_id = any($1::uuid[]) and estado = 'pendiente' and para <> 'steph'`, [ids, d.email]);
    else await q(`update mails set estado = 'cancelado', error = 'la persona quedó sin mail' where reserva_id = any($1::uuid[]) and estado = 'pendiente' and para <> 'steph'`, [ids]);
  });
  return null;
}
