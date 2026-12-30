import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { linkWhatsApp } from '@/lib/admin-form';
import { reservasDePersona } from '@/lib/alumnas';
import { adminActual } from '@/lib/auth';
import { etiquetaFecha, peso, ymdAR } from '@/lib/format';
import { datosPersona, estadoPago, METODOS, ORIGENES } from '@/lib/personas';
import { Insignia, Titulo } from '../../../componentes';
import { borrarCargaManual, corregirAlumna, marcarPagado } from '../../../actions';
import { Formulario } from '../../Formulario';

export const metadata = { title: 'Alumna' };

const SIN_LUGAR: Record<string, string> = { pendiente: 'Falta el pago', espera: 'Lista de espera', cancelada: 'Cancelada', expirada: 'Venció sin pago' };

export default function Ficha(props: PageProps<'/admin/alumnas/[id]'>) {
  return <Suspense fallback={<p className="empty">Cargando…</p>}><Contenido {...props} /></Suspense>;
}

async function Contenido({ params }: PageProps<'/admin/alumnas/[id]'>) {
  await connection();
  const [{ id }, admin] = await Promise.all([params, adminActual()]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const g = await reservasDePersona(id);
  if (!g) notFound();
  const p = datosPersona(g);
  const puede = admin?.rol === 'admin';
  const ahora = new Date();
  const dia = (r: (typeof g)[number]) => new Date(r.inicio ?? r.created_at);
  const filas = [...g].sort((a, b) => +dia(b) - +dia(a));
  const conf = filas.filter((r) => r.estado === 'confirmada');
  const hechos = conf.filter((r) => dia(r) <= ahora);
  const debe = conf.reduce((s, r) => s + Math.max(0, r.monto_total - r.monto_pagado), 0);

  return (
    <>
      <Titulo titulo={p.nombre} sub={[p.tel, p.email].filter(Boolean).join(' · ') || 'Sin datos de contacto'}>
        <Link className="btn sec sm" href="/admin/alumnas">Volver a Alumnas</Link>
        {p.tel && <a className="btn sec sm" href={linkWhatsApp(p.tel, `Hola ${p.nombre.split(' ')[0]}`)} target="_blank" rel="noopener">WhatsApp</a>}
        {puede && <Link className="btn sm" href={`/admin/alumnas/nueva?de=${id}`}>Sumarla a otro curso</Link>}
      </Titulo>
      <div className="grid3" style={{ marginBottom: 20 }}>
        <div className="card stat"><b>{hechos.length}</b><span>{hechos.length === 1 ? 'curso hecho' : 'cursos hechos'}{conf.length > hechos.length ? ` y ${conf.length - hechos.length} por venir` : ''}</span></div>
        <div className="card stat"><b>{peso(conf.reduce((s, r) => s + r.monto_pagado, 0))}</b><span>pagó en total</span></div>
        <div className="card stat"><b>{peso(debe)}</b><span>le falta pagar</span></div>
      </div>
      <section className="card" style={{ marginBottom: 20 }} aria-labelledby="h-cursos">
        <h2 id="h-cursos">Sus cursos</h2>
        <div className="tablewrap"><table>
          <thead><tr><th>Curso</th><th>Cuándo</th><th>Pago</th><th>Cómo llegó</th>{puede && <th>Acciones</th>}</tr></thead>
          <tbody>{filas.map((r) => {
            const [tono, t] = estadoPago(r);
            const resto = r.monto_total - r.monto_pagado;
            return (
              <tr key={r.id}>
                <td><b>{r.curso}</b><small>Código {r.codigo}</small>{r.notas && <small>{r.notas}</small>}</td>
                <td>{r.inicio ? `${etiquetaFecha({ inicio: new Date(r.inicio).toISOString(), otrasClases: r.otras_clases ?? '' })} de ${ymdAR(r.inicio).slice(0, 4)}` : 'Sin fecha'}{r.hora && <small>{r.hora}</small>}
                  {r.estado === 'confirmada' && <small>{dia(r) <= ahora ? 'Ya se dio' : 'Por venir'}</small>}</td>
                <td>{r.estado === 'confirmada' ? <Insignia tono={tono}>{t}</Insignia> : <Insignia tono="neutral">{SIN_LUGAR[r.estado]}</Insignia>}
                  {r.monto_total > 0 && <small>{peso(r.monto_total)} · {METODOS[r.metodo]}</small>}{r.estado === 'confirmada' && resto > 0 && <small>Resta {peso(resto)}</small>}</td>
                <td>{ORIGENES[r.origen]}</td>
                {puede && <td><div className="tools">
                  {r.estado === 'confirmada' && resto > 0 && <form action={marcarPagado}><input type="hidden" name="id" value={r.id} /><button className="btn ok sm" type="submit">{r.monto_pagado > 0 ? 'Marcar saldo pagado' : 'Marcar pago recibido'}</button></form>}
                  {r.origen !== 'web' && <details><summary className="btn bad sm" style={{ listStyle: 'none' }}>Borrar</summary>
                    <form action={borrarCargaManual} style={{ marginTop: 6 }}><input type="hidden" name="id" value={r.id} />
                      <small style={{ display: 'block', marginBottom: 6 }}>Es para una carga equivocada: desaparece del historial y no se puede recuperar.</small>
                      <button className="btn bad sm" type="submit">Sí, borrar esta carga</button></form></details>}
                </div></td>}
              </tr>
            );
          })}</tbody>
        </table></div>
      </section>
      {puede && (
        <details className="card">
          <summary style={{ cursor: 'pointer', fontWeight: 700, minHeight: 40 }}>Corregir sus datos</summary>
          <div style={{ paddingTop: 14 }}>
            <Formulario accion={corregirAlumna} boton="Guardar datos">
              <input type="hidden" name="id" value={id} />
              <div className="row3">
                <div className="f"><label htmlFor="nombre">Nombre y apellido</label><input id="nombre" name="nombre" required defaultValue={p.nombre} /></div>
                <div className="f"><label htmlFor="tel">WhatsApp</label><input id="tel" name="tel" defaultValue={p.tel} /></div>
                <div className="f"><label htmlFor="email">Email</label><input id="email" name="email" type="email" defaultValue={p.email} /></div>
              </div>
            </Formulario>
          </div>
        </details>
      )}
    </>
  );
}
