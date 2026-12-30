import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { leerHistorial, type FilaHistorial } from '@/lib/alumnas';
import { adminActual } from '@/lib/auth';
import { etiquetaFecha, partes, peso, ymdAR } from '@/lib/format';
import { agruparPersonas, estadoPago, ORIGENES } from '@/lib/personas';
import { Insignia, Titulo } from '../../componentes';

export const metadata = { title: 'Historial de cursos' };

export default function Historial(props: PageProps<'/admin/historial'>) {
  return <Suspense fallback={<p className="empty">Cargando…</p>}><Contenido {...props} /></Suspense>;
}

type Grupo = { id: string; inicio: Date; dado: boolean; gente: FilaHistorial[] };
const cobrado = (rs: FilaHistorial[]) => rs.reduce((s, r) => s + r.monto_pagado, 0);
const alumnas = (n: number) => (n === 1 ? '1 alumna' : `${n} alumnas`);

async function Contenido({ searchParams }: PageProps<'/admin/historial'>) {
  await connection();
  const [sp, admin, filas] = await Promise.all([searchParams, adminActual(), leerHistorial()]);
  const puede = admin?.rol === 'admin';
  const ahora = new Date();
  const conf = filas.filter((r) => r.estado === 'confirmada' && r.inicio);
  const anioDe = (r: FilaHistorial) => ymdAR(r.inicio!).slice(0, 4);
  const actual = ymdAR(ahora).slice(0, 4);
  const anios = [...new Set([actual, ...conf.map(anioDe)])].sort().reverse();
  const anio = anios.find((a) => a === sp.anio) ?? (conf.some((r) => anioDe(r) === actual) ? actual : anios[0]);

  const porFecha = new Map<string, Grupo>();
  for (const r of conf.filter((x) => anioDe(x) === anio)) {
    const g = porFecha.get(r.fecha_id!) ?? { id: r.fecha_id!, inicio: new Date(r.inicio!), dado: new Date(r.inicio!) <= ahora, gente: [] };
    g.gente.push(r);
    porFecha.set(g.id, g);
  }
  const grupos = [...porFecha.values()].sort((a, b) => +b.inicio - +a.inicio);
  const dados = grupos.filter((g) => g.dado), vienen = grupos.filter((g) => !g.dado).reverse();
  const gente = dados.flatMap((g) => g.gente);

  const porCurso = [...new Set(dados.map((g) => g.gente[0].curso))]
    .map((curso) => { const gs = dados.filter((g) => g.gente[0].curso === curso); const rs = gs.flatMap((g) => g.gente); return { curso, veces: gs.length, n: rs.length, total: cobrado(rs) }; })
    .sort((a, b) => b.n - a.n);
  const meses = [...new Set(dados.map((g) => partes(g.inicio.toISOString()).mesLargo))];

  const tarjeta = (g: Grupo) => {
    const r0 = g.gente[0], resta = g.gente.reduce((s, r) => s + Math.max(0, r.monto_total - r.monto_pagado), 0);
    return (
      <details key={g.id} style={{ borderTop: '1px solid var(--line)', padding: '12px 0' }}>
        <summary style={{ cursor: 'pointer', display: 'flex', flexWrap: 'wrap', gap: '4px 14px', alignItems: 'center', minHeight: 40 }}>
          <b>{r0.curso}</b>
          <span style={{ color: 'var(--muted)' }}>{etiquetaFecha({ inicio: g.inicio.toISOString(), otrasClases: r0.otras_clases ?? '' })}{r0.hora ? ` · ${r0.hora}` : ''}</span>
          <Insignia tono={g.dado ? 'good' : 'warn'}>{alumnas(g.gente.length)}</Insignia>
          <span>{peso(cobrado(g.gente))}</span>
          {resta > 0 && <Insignia tono="bad">Falta cobrar {peso(resta)}</Insignia>}
        </summary>
        <div className="tablewrap" style={{ marginTop: 8 }}><table>
          <thead><tr><th>Alumna</th><th>Contacto</th><th>Pago</th><th>Cómo llegó</th></tr></thead>
          <tbody>{[...g.gente].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((r) => {
            const [tono, t] = estadoPago(r);
            return <tr key={r.id}><td><b><Link href={`/admin/alumnas/${r.id}`}>{r.nombre}</Link></b></td><td>{r.tel || '–'}<small>{r.email}</small></td>
              <td><Insignia tono={tono}>{t}</Insignia>{r.monto_total > 0 && <small>{peso(r.monto_pagado)} de {peso(r.monto_total)}</small>}</td><td>{ORIGENES[r.origen]}</td></tr>;
          })}</tbody>
        </table></div>
        {puede && <p style={{ margin: '10px 0 0' }}><Link className="btn sec sm" href={`/admin/alumnas/nueva?fecha=${g.id}`}>+ Sumar alumna a este grupo</Link></p>}
      </details>
    );
  };

  return (
    <>
      <Titulo titulo="Historial de cursos" sub="Los cursos que diste cada año y quiénes los hicieron.">
        {puede && <Link className="btn" href="/admin/alumnas/nueva">+ Sumar alumna a mano</Link>}
      </Titulo>
      <nav className="tabs" aria-label="Elegir año">{anios.map((a) => <Link key={a} href={`/admin/historial?anio=${a}`} aria-current={a === anio}>{a}</Link>)}</nav>
      <div className="grid3" style={{ marginBottom: 20 }}>
        <div className="card stat"><b>{dados.length}</b><span>{dados.length === 1 ? 'curso dado' : 'cursos dados'} en {anio}</span></div>
        <div className="card stat"><b>{agruparPersonas(gente).length}</b><span>alumnas distintas</span></div>
        <div className="card stat"><b>{peso(cobrado(gente))}</b><span>cobrado por esos cursos</span></div>
      </div>
      <div className="stack">
        {porCurso.length > 0 && <section className="card" aria-labelledby="h-porcurso">
          <h2 id="h-porcurso">Resumen por curso</h2>
          <div className="tablewrap"><table>
            <thead><tr><th>Curso</th><th>Veces que se dio</th><th>Alumnas</th><th>Cobrado</th></tr></thead>
            <tbody>{porCurso.map((c) => <tr key={c.curso}><td><b>{c.curso}</b></td><td>{c.veces}</td><td>{c.n}</td><td>{peso(c.total)}</td></tr>)}</tbody>
          </table></div>
        </section>}
        {vienen.length > 0 && <section className="card" aria-labelledby="h-vienen"><h2 id="h-vienen">Por venir</h2>{vienen.map(tarjeta)}</section>}
        {meses.map((m) => <section className="card" key={m} aria-labelledby={`h-${m}`}><h2 id={`h-${m}`}>{m.charAt(0).toUpperCase() + m.slice(1)}</h2>
          {dados.filter((g) => partes(g.inicio.toISOString()).mesLargo === m).map(tarjeta)}</section>)}
        {!grupos.length && <p className="empty">Todavía no hay cursos con alumnas en {anio}. {puede && <Link href="/admin/alumnas/nueva">Sumá la primera</Link>}</p>}
      </div>
    </>
  );
}
