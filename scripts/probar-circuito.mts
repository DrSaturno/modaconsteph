/* Prueba del circuito completo de reservas: `npm run probar`.
 * Usa una base en memoria y simula Brevo y Mercado Pago: no toca la base real, no manda mails y no cobra nada. */
process.env.NEXT_PHASE = 'phase-production-build'; // base en memoria (ver src/lib/db.ts)
for (const k of ['DATABASE_URL', 'VERCEL', 'RESEND_API_KEY', 'META_CAPI_TOKEN', 'GA4_API_SECRET', 'MCS_MAILS_A_CARPETA', 'MCS_SIMULAR_PAGOS']) delete process.env[k];
Object.assign(process.env, { BREVO_API_KEY: 'prueba', MP_ACCESS_TOKEN: 'prueba', MP_WEBHOOK_SECRET: 'secreto', SITE_URL: 'https://prueba.test' });

type Mail = { para: string; asunto: string; texto: string };
let brevoRechaza = false;
let correos: Mail[] = [];
const pagosMP: { id: number; status: string; transaction_amount: number; external_reference: string }[] = [];
globalThis.fetch = (async (u: string | URL, o?: RequestInit) => {
  const url = new URL(String(u));
  const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
  if (url.hostname === 'api.brevo.com') {
    if (brevoRechaza) return json({ message: 'We have detected you are using an unrecognised IP address' }, 401);
    const b = JSON.parse(String(o?.body));
    correos.push({ para: b.to[0].email, asunto: b.subject, texto: b.textContent });
    return json({ messageId: '1' }, 201);
  }
  if (url.pathname === '/checkout/preferences') return json({ id: 'pref', init_point: 'https://mp.test/pagar' }, 201);
  if (url.pathname === '/v1/payments/search') return json({ results: pagosMP.filter((p) => p.external_reference === url.searchParams.get('external_reference') && p.status === 'approved') });
  throw new Error(`Llamada externa no simulada: ${url.hostname}${url.pathname}`);
}) as typeof fetch;
console.error = () => undefined;

const { query } = await import('../src/lib/db');
const R = await import('../src/lib/reservas');
const C = await import('../src/lib/mail/cola');
const { horaDeInicio } = await import('../src/lib/admin-form');
const { firmaValida } = await import('../src/lib/mp');
const { default: crypto } = await import('node:crypto');

let mal = 0;
const ok = (que: string, bien: boolean, detalle: unknown = '') => { if (!bien) mal++; console.log(`${bien ? '  bien ' : '  MAL  '} ${que}${bien ? '' : ` → ${JSON.stringify(detalle)}`}`); };
const una = async (s: string, p: unknown[] = []) => (await query(s, p))[0];
const enDias = (d: number) => new Date(Date.now() + d * 86400_000).toISOString();

await query(`insert into ajustes (clave, valor) values ('mail_steph', '"steph@prueba.test"'), ('remitente_email', '"hola@prueba.test"') on conflict (clave) do update set valor = excluded.valor`);
await query(`update fechas set estado = 'cerrada'`);
const curso = await una(`select id, precio from cursos where kind = 'fecha' and tipo = 'presencial' and activo limit 1`);
await query(`update cursos set medios = 'todos' where id = $1`, [curso.id]);
const nuevaFecha = async (cupo: number, dias = 10) => (await una(`insert into fechas (curso_id, inicio, hora, cupo, estado) values ($1,$2,'11:00 a 13:00',$3,'abierta') returning id`, [curso.id, enDias(dias), cupo])).id as string;
let n = 0;
const reservar = (fechaId: string, metodo: string, extra = {}) => R.crearReserva({ cursoId: curso.id, fechaId, nombre: `Alumna Prueba${++n}`, email: `a${n}@prueba.test`, tel: '1123456789', modo: 'total', metodo, ...extra }, `ip${n}`);
const codigoDe = (r: Awaited<ReturnType<typeof reservar>>) => { if (!r.ok) throw new Error(r.error); return r.codigo!; };
const estado = async (c: string) => una(`select * from reservas where codigo = $1`, [c]);

console.log('\nTransferencia');
const f1 = await nuevaFecha(2);
correos = [];
const t1 = codigoDe(await reservar(f1, 'transferencia'));
ok('la alumna recibe los datos para pagar', correos.some((m) => m.para === `a${n}@prueba.test` && /falta tu pago/.test(m.asunto)), correos.map((m) => m.asunto));
ok('Steph recibe el aviso de la reserva', correos.some((m) => m.para === 'steph@prueba.test' && /Nueva reserva/.test(m.asunto)));
ok('Steph recibe el aviso de último lugar', correos.some((m) => /Queda 1 lugar/.test(m.asunto)));
correos = [];
await R.confirmarPago(t1, { monto: curso.precio });
ok('al marcar el pago queda confirmada', (await estado(t1)).estado === 'confirmada');
ok('la alumna recibe la confirmación', correos.some((m) => /Tu lugar está reservado/.test(m.asunto)), correos.map((m) => m.asunto));
ok('marcarlo dos veces no suma el pago dos veces', (await R.confirmarPago(t1, { monto: curso.precio })) === 'ya_confirmada' && (await estado(t1)).monto_pagado === curso.precio);

console.log('\nBrevo rechaza los envíos (lo que pasó en diciembre)');
brevoRechaza = true; correos = [];
const f2 = await nuevaFecha(5);
const t2 = codigoDe(await reservar(f2, 'transferencia'));
for (let i = 0; i < 8; i++) await C.procesarCola();
const trab = await query(`select estado, intentos, error from mails where reserva_id = $1`, [(await estado(t2)).id]);
ok('la reserva se toma igual', (await estado(t2)).estado === 'pendiente');
ok('los mails quedan esperando, sin darse por perdidos', trab.length === 2 && trab.every((m) => m.estado === 'pendiente' && m.intentos === 0 && m.error), trab);
brevoRechaza = false;
const re = await C.reintentarFallidos();
ok('al arreglar Brevo salen con un botón', re.enviados >= 2 && re.errores === 0 && correos.some((m) => /falta tu pago/.test(m.asunto)), re);

console.log('\nMercado Pago');
const m1 = codigoDe(await reservar(f2, 'mp'));
ok('sin pago no se confirma', !(await R.conciliarPago(m1)) && (await estado(m1)).estado === 'pendiente');
pagosMP.push({ id: 900, status: 'approved', transaction_amount: curso.precio, external_reference: m1 });
ok('si el aviso no llega, la web lo averigua sola', (await R.conciliarPendientes()) === 1 && (await estado(m1)).estado === 'confirmada');
const m2 = codigoDe(await reservar(f2, 'mp'));
ok('un monto distinto no confirma', (await R.confirmarConMP({ id: 901, status: 'approved', transaction_amount: 1, external_reference: m2 })) === 'monto_distinto' && (await estado(m2)).estado === 'pendiente');
const ts = '1', man = `id:123;request-id:r1;ts:${ts};`;
const v1 = crypto.createHmac('sha256', 'secreto').update(man).digest('hex');
ok('la firma del aviso se valida', firmaValida(new Headers({ 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': 'r1' }), '123') && !firmaValida(new Headers({ 'x-signature': `ts=${ts},v1=00` }), '123'));

console.log('\nCupos');
const f3 = await nuevaFecha(1);
const c1 = codigoDe(await reservar(f3, 'mp'));
ok('con el cupo tomado no deja reservar', !(await reservar(f3, 'transferencia')).ok);
await query(`update reservas set vence_en = now() - interval '1 minute' where codigo = $1`, [c1]);
const c2 = codigoDe(await reservar(f3, 'transferencia'));
await R.confirmarPago(c2, { monto: curso.precio });
correos = [];
const tarde = { id: 902, status: 'approved', transaction_amount: curso.precio, external_reference: c1 };
ok('un pago tardío no sobrevende el lugar', (await R.confirmarConMP(tarde)) === 'fuera_de_plazo' && (await estado(c1)).estado !== 'confirmada');
ok('Steph se entera de ese pago', correos.some((m) => /PAGÓ DESPUÉS/.test(m.texto)));
await R.confirmarConMP(tarde); await R.confirmarPago(c1, { monto: curso.precio });
ok('los avisos repetidos no inflan el monto', (await estado(c1)).monto_pagado === curso.precio, (await estado(c1)).monto_pagado);
await query(`update fechas set cupo = 2 where id = $1`, [f3]);
ok('si Steph suma un lugar, se puede confirmar', (await R.confirmarPago(c1, { monto: curso.precio })) === 'confirmada' && (await estado(c1)).monto_pagado === curso.precio);
correos = [];
const e1 = codigoDe(await reservar(f3, 'transferencia', { espera: true }));
ok('lista de espera: queda anotada y Steph se entera', (await estado(e1)).estado === 'espera' && correos.some((m) => m.para === 'steph@prueba.test' && /lista de espera/.test(m.texto)));

console.log('\nMails programados');
const ya = async (plantilla: string, codigo: string, para = 'x@prueba.test') => { correos = []; return C.enviarMail(await C.encolar(query, { plantilla, para, reservaId: (await estado(codigo)).id })); };
ok('invitación sin próximo curso: no sale', (await ya('invitacion_siguiente', c2)) === 'omitido');
await nuevaFecha(4, 40);
ok('invitación con próximo curso: sale completa', (await ya('invitacion_siguiente', c2)) === 'enviado' && !/\[/.test(correos[0].asunto + correos[0].texto), correos[0]);
for (const p of ['confirmacion', 'recordatorio', 'aviso_dia', 'resena', 'steph_reserva', 'steph_ultimo_lugar']) ok(`${p}: sin datos en blanco`, (await ya(p, c2)) === 'enviado' && !/\[[a-z_ ]+\]/i.test(correos[0].asunto + correos[0].texto), correos[0]);
await query(`update fechas set inicio = now() - interval '2 hours' where id = $1`, [f3]);
ok('recordatorios atrasados no salen', (await ya('recordatorio', c2)) === 'omitido' && (await ya('aviso_dia', c2)) === 'omitido');

console.log('\nGift card');
const g = await una(`select id, precio from cursos where kind = 'regalo' limit 1`);
correos = [];
const gr = await R.crearReserva({ cursoId: g.id, fechaId: null, nombre: 'Mariana Compra', email: 'm@prueba.test', tel: '1123456789', modo: 'total', metodo: 'transferencia', regalo: { para: 'Lucía Recibe', paraEmail: 'l@prueba.test', mensaje: 'Feliz cumple', envio: '' } }, 'ipg');
await R.confirmarPago(gr.ok ? gr.codigo! : '', { monto: g.precio });
const reg = correos.find((m) => m.para === 'l@prueba.test');
ok('saluda a quien la recibe', !!reg && /^Hola Lucía/.test(reg.texto) && /Mariana/.test(reg.texto), reg);

console.log('\nPrecios');
const { precioEfectivo } = await import('../src/lib/format');
const base = { precio: 200000, precio_lista: 200000 };
const px = (precio: number, lista: number | null, hasta: string | null) => precioEfectivo(base, { precio, precio_lista: lista, precio_hasta: hasta }, new Date());
ok('promo vigente: cobra la promo y tacha la lista', px(200000, 225000, enDias(5)).precio === 200000 && px(200000, 225000, enDias(5)).lista === 225000);
ok('promo vencida: cobra la lista, sin tachado', px(200000, 225000, enDias(-5)).precio === 225000 && px(200000, 225000, enDias(-5)).lista === null);
ok('lista igual al precio: no tacha nada', px(200000, 200000, enDias(5)).lista === null && precioEfectivo(base, null, new Date()).lista === null);

const { usarPrecioDelCurso } = await import('../src/lib/precios');
const fp = await nuevaFecha(4, 20);
await query(`update fechas set precio = 111000, precio_lista = 222000, precio_hasta = now() + interval '3 days' where id = $1`, [fp]);
const vieja = codigoDe(await reservar(fp, 'transferencia'));
ok('al cambiar el precio del curso, sus fechas lo toman', (await usarPrecioDelCurso(curso.id)) >= 1 && (await una(`select precio, precio_lista, precio_hasta from fechas where id = $1`, [fp])).precio === null);
ok('la reserva ya hecha mantiene su precio', (await estado(vieja)).monto_total === 111000);
ok('la reserva nueva usa el del curso', (await estado(codigoDe(await reservar(fp, 'transferencia')))).monto_total === curso.precio);

console.log('\nAlumnas cargadas a mano e historial');
const A = await import('../src/lib/alumnas');
const P = await import('../src/lib/personas');
const manual = (x: object) => A.cargarAlumna({ cursoId: curso.id, cursoNuevo: '', fechaId: '', dia: '', horario: '', nombre: '', email: '', tel: '', origen: 'whatsapp', metodo: 'efectivo', precio: 50000, pago: 'total', sena: null, notas: '', aunqueCompleta: false, avisar: false, ...x });
const fila = (id: string) => una(`select r.*, f.estado as f_estado, f.inicio from reservas r join fechas f on f.id = r.fecha_id where r.id = $1`, [id]);
const libres = async (f: string) => (await una(`select libres from fechas_cupo where id = $1`, [f])).libres;
const idDe = (r: Awaited<ReturnType<typeof manual>>) => { if (!r.ok) throw new Error(r.error); return r.id; };
const fm = await nuevaFecha(2, 15);
correos = [];
const xm1 = idDe(await manual({ fechaId: fm, nombre: 'Camila Rossi', tel: '11 5555-1234', pago: 'sena', sena: 20000 }));
ok('ocupa un lugar y queda confirmada con su seña', (await libres(fm)) === 1 && (await fila(xm1)).estado === 'confirmada' && (await fila(xm1)).monto_pagado === 20000 && (await fila(xm1)).monto_total === 50000);
ok('sin tildar el aviso no sale ningún mail', correos.length === 0 && (await query(`select 1 from mails where reserva_id = $1`, [xm1])).length === 0);
const rep = await manual({ fechaId: fm, nombre: 'Cami Rossi', tel: '+54 9 11 5555 1234' });
ok('no deja cargar dos veces a la misma persona', !rep.ok && /ya está anotada/.test(rep.error), rep);
const xm2 = idDe(await manual({ fechaId: fm, nombre: 'Lucía Paz', email: 'lucia@prueba.test', avisar: true }));
ok('con el aviso: le llega la confirmación solo a ella y quedan los recordatorios', correos.length === 1 && correos[0].para === 'lucia@prueba.test' && !/\[/.test(correos[0].texto) && (await query(`select 1 from mails where reserva_id = $1 and estado = 'pendiente'`, [xm2])).length === 4, correos);
const llena = await manual({ fechaId: fm, nombre: 'Tercera Persona' });
ok('fecha completa: avisa, y entra solo si Steph lo confirma', !llena.ok && /completa/.test(llena.error) && (await manual({ fechaId: fm, nombre: 'Tercera Persona', aunqueCompleta: true })).ok, llena);
const web = await reservar(fm, 'transferencia');
ok('la web no vende más lugares en esa fecha', !web.ok && /completaron/.test(web.error), web);
const fw = await nuevaFecha(3, 16);
await reservar(fw, 'transferencia', { nombre: 'Julia Web', email: 'julia@prueba.test' });
const jw = await manual({ fechaId: fw, nombre: 'Julia Web', email: 'JULIA@prueba.test' });
ok('si ya reservó por la web sin pagar, manda a marcar ese pago', !jw.ok && /Marcar pago recibido/.test(jw.error), jw);

const xv1 = idDe(await manual({ dia: '2026-03-14', horario: '11 a 13', nombre: 'Camila Rossi', email: 'cami@prueba.test', tel: '1155551234' }));
const xv2 = idDe(await manual({ dia: '2026-03-14', horario: '', nombre: 'Ana Pérez', precio: null }));
ok('un curso viejo crea su fecha una sola vez, cerrada y con la fecha de entonces', (await fila(xv1)).fecha_id === (await fila(xv2)).fecha_id && (await fila(xv1)).f_estado === 'cerrada' && new Date((await fila(xv1)).created_at).getFullYear() === 2026 && new Date((await fila(xv1)).created_at).getMonth() === 2);
const xo1 = idDe(await manual({ cursoId: '', cursoNuevo: 'Taller de estilo', dia: '2025-08-02', nombre: 'Camila Rossi', tel: '1155551234' }));
const xo2 = idDe(await manual({ cursoId: '', cursoNuevo: 'taller de  estilo', dia: '2025-08-02', nombre: 'Ana Pérez' }));
ok('un curso que no estaba se crea oculto y una sola vez', (await fila(xo1)).curso_id === (await fila(xo2)).curso_id && (await una(`select activo from cursos where id = $1`, [(await fila(xo1)).curso_id])).activo === false);
ok('junta todos los cursos de la misma persona', (await A.reservasDePersona(xm1))?.length === 3 && (await A.reservasDePersona(xv2))?.length === 2, (await A.reservasDePersona(xm1))?.length);
const per = (nombre: string, email = '', tel = '') => ({ nombre, email, tel });
ok('dos personas con el mismo teléfono no se mezclan', P.agruparPersonas([per('Ana Paz', '', '1144443333'), per('Inés Paz', '', '1144443333')]).length === 2);
await A.corregirPersona(xm2, per('Lucía Paz', 'lucia.nueva@prueba.test', ''));
ok('al corregir el mail, los recordatorios van al nuevo', (await query(`select 1 from mails where reserva_id = $1 and estado = 'pendiente' and para = 'lucia.nueva@prueba.test'`, [xm2])).length === 4);
ok('datos incompletos no se guardan', !(await manual({ fechaId: fw, nombre: 'Al' })).ok && !(await manual({ fechaId: fw, nombre: 'Sin Seña', pago: 'sena' })).ok && !(await manual({ nombre: 'Sin Fecha' })).ok && !(await manual({ fechaId: fw, nombre: 'Mail Malo', email: 'x@' })).ok);
const { readFileSync } = await import('node:fs');
const alters = readFileSync('db/schema.sql', 'utf8').split('\n').filter((l) => /^alter table reservas/.test(l));
for (const l of [...alters, ...alters]) await query(l);
ok('actualizar la base dos veces no cambia nada', (await fila(xm1)).origen === 'whatsapp');

console.log('\nFotos de los cursos');
const Fo = await import('../src/lib/fotos');
const Ca = await import('../src/lib/caratula');
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300_000, 7)]);
const sf = await Fo.guardarFoto(jpg, 'Mi foto');
const fid = 'foto' in sf ? sf.foto.id : '';
ok('guarda la foto y la devuelve igual', !!fid && !!(await Fo.leerFoto(fid))?.equals(jpg), sf);
ok('rechaza lo que no es una foto y lo que pesa de más', 'error' in (await Fo.guardarFoto(Buffer.from('<svg onload=alert(1)>'), 'x')) && 'error' in (await Fo.guardarFoto(Buffer.concat([jpg, Buffer.alloc(700_000)]), 'x')));
const cfgFoto = (foto: unknown) => Ca.normalizarCaratula({ foto }, 'presencial').foto;
ok('solo acepta fotos de la galería o subidas', cfgFoto('labiales') === 'labiales' && cfgFoto(fid) === fid && cfgFoto('../../.env') === '' && cfgFoto(undefined) === '');
ok('están todos los archivos de la galería', (await Promise.all(Ca.FOTOS.map((x) => Fo.leerFoto(x.id)))).every(Boolean));
const cf = await una(`select id, caratula from cursos limit 1`);
await query(`update cursos set caratula = $2::text::jsonb where id = $1`, [cf.id, JSON.stringify({ ...cf.caratula, foto: fid })]);
ok('no borra una foto en uso', (await Fo.borrarFotoSubida(fid)).length === 1 && !!(await Fo.leerFoto(fid)));
await query(`update cursos set caratula = $2::text::jsonb where id = $1`, [cf.id, JSON.stringify(cf.caratula)]);
ok('borra la que nadie usa', (await Fo.borrarFotoSubida(fid)).length === 0 && (await Fo.leerFoto(fid)) === null);

console.log('\nHorarios');
for (const [t, h] of [['15 a 17 horas', '15:00'], ['11:00 a 13:30', '11:00'], ['19 h', '19:00'], ['19:00 a 20:30 h (Argentina)', '19:00'], ['a confirmar', null]] as const) ok(`"${t}" empieza ${h ?? '(sin hora)'}`, horaDeInicio(t) === h, horaDeInicio(t));

console.log(mal ? `\n${mal} pruebas fallaron` : '\nTodo bien');
process.exit(mal ? 1 : 0);
