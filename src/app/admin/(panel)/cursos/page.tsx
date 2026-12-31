import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { adminActual } from '@/lib/auth';
import { propsAfiche } from '@/lib/afiche';
import { propsCaratula } from '@/lib/caratula';
import { query } from '@/lib/db';
import { etiquetaFecha, partes, peso, precioEfectivo, TIPO_ROTULO } from '@/lib/format';
import { Afiche } from '@/components/Afiche';
import { Caratula } from '@/components/Caratula';
import { CopiarLink } from '@/components/CopiarLink';
import { siteUrl } from '@/lib/ajustes';
import { Aviso, Insignia, Titulo } from '../../componentes';
import { activarCurso, cambiarEstadoFecha, duplicarFecha } from '../../actions';

export const metadata = { title: 'Cursos y fechas' };

type Precios = Parameters<typeof precioEfectivo>;

/** El precio que la web cobra hoy por esta fecha, avisando si no es el del curso. */
function PrecioFecha({ curso, fecha }: { curso: Precios[0]; fecha: NonNullable<Precios[1]> }) {
  const ahora = new Date();
  const { precio } = precioEfectivo(curso, fecha, ahora);
  if (precio == null) return '–';
  const vencida = fecha.precio != null && fecha.precio_hasta && new Date(fecha.precio_hasta) <= ahora && precio !== fecha.precio;
  const fin = vencida ? partes(new Date(fecha.precio_hasta!).toISOString()) : null;
  return (
    <>
      {peso(precio)}
      {fin && <small>La promo de {peso(fecha.precio!)} venció el {fin.num} de {fin.mesLargo}</small>}
      {curso.precio != null && precio !== curso.precio && <small>Distinto al precio del curso. Si cambiás el del curso, se actualiza.</small>}
    </>
  );
}

export default function Cursos(props: PageProps<'/admin/cursos'>) {
  return <Suspense fallback={<p className="empty">Cargando…</p>}><Contenido {...props} /></Suspense>;
}

async function Contenido({ searchParams }: PageProps<'/admin/cursos'>) {
  await connection();
  const [sp, admin] = await Promise.all([searchParams, adminActual()]);
  const cursos = await query(`select * from cursos order by activo desc, orden, nombre`);
  const fechas = await query(`select * from fechas_cupo where inicio > now() - interval '1 day' order by inicio`);
  const puede = admin?.rol === 'admin';

  return (
    <>
      <Titulo titulo="Cursos y fechas" sub="Todo lo publicado y lo que está en borrador. Duplicá una fecha para repetirla el mes que viene.">
        {puede && <Link className="btn" href="/admin/cursos/nuevo">+ Cargar un curso</Link>}
      </Titulo>
      <Aviso ok={typeof sp.ok === 'string' ? sp.ok : undefined} />
      <div className="stack">
        {cursos.map((c) => {
          const fs = fechas.filter((f) => f.curso_id === c.id);
          return (
            <section className="card" key={c.id} aria-label={c.nombre} style={c.activo ? undefined : { opacity: 0.7 }}>
              <div className="curso-h">
                <div className="curso-id">
                  <div className="curso-th">{c.caratula?.foto && c.kind !== 'regalo' ? <Afiche {...propsAfiche({ nombre: c.nombre, tipo: c.tipo, kind: c.kind, duracion: c.duracion, orden: c.orden, caratula: c.caratula })} mini sizes="140px" /> : <Caratula {...propsCaratula({ nombre: c.nombre, corto: c.corto, tipo: c.tipo, kind: c.kind, duracion: c.duracion, caratula: c.caratula, orden: c.orden, fechas: fs.map((f) => ({ cupo: f.cupo })) })} className="cv-chica" sizes="132px" />}</div>
                  <div>
                    <h2 style={{ margin: 0 }}><Link href={`/admin/cursos/${c.id}`}>{c.nombre}</Link></h2>
                    <small style={{ color: 'var(--muted)' }}>{c.precio ? `${peso(c.precio)} · ` : ''}{c.duracion}</small>
                  </div>
                </div>
                <div className="tools">
                  <Insignia tono="neutral">{TIPO_ROTULO[c.tipo as keyof typeof TIPO_ROTULO]}</Insignia>
                  {!c.activo && <Insignia tono="warn">Oculto en la web</Insignia>}
                  {c.activo && <CopiarLink url={`${siteUrl()}/cursos/${c.slug}`} titulo={c.nombre} className="btn sec sm" etiqueta="Copiar link" />}
                  {puede && <Link className="btn sec sm" href={`/admin/cursos/${c.id}`}>Editar</Link>}
                  {puede && <form action={activarCurso}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="activo" value={c.activo ? '0' : '1'} /><button className="btn sec sm" type="submit">{c.activo ? 'Ocultar' : 'Mostrar en la web'}</button></form>}
                </div>
              </div>
              {c.kind === 'consulta' || c.kind === 'regalo'
                ? <p style={{ color: 'var(--muted)', margin: 0 }}>{c.kind === 'consulta' ? 'Se reserva con una consulta: no tiene fechas.' : 'Es una gift card: no tiene fechas.'}</p>
                : fs.length === 0 ? <p className="empty">Sin fechas próximas. {puede && <Link href={`/admin/cursos/${c.id}#fechas`}>Agregá una</Link>}</p> : (
                  <div className="tablewrap"><table>
                    <thead><tr><th>Fecha</th><th>Lugares</th><th>Precio</th><th>Estado</th>{puede && <th>Acciones</th>}</tr></thead>
                    <tbody>{fs.map((f) => (
                      <tr key={f.id}>
                        <td><b>{etiquetaFecha({ inicio: new Date(f.inicio).toISOString(), otrasClases: f.otras_clases })}</b><small>{f.hora}</small></td>
                        <td>{c.kind === 'slot' ? (f.libres ? 'Libre' : 'Reservado') : `${f.libres} libres de ${f.cupo}`}</td>
                        <td><PrecioFecha curso={c as Precios[0]} fecha={f as NonNullable<Precios[1]>} /></td>
                        <td><Insignia tono={f.estado === 'abierta' ? 'good' : f.estado === 'borrador' ? 'warn' : 'neutral'}>{f.estado === 'abierta' ? 'Publicada' : f.estado === 'borrador' ? (f.publicar_en ? 'Programada' : 'Borrador') : 'Cerrada'}</Insignia></td>
                        {puede && <td><div className="tools">
                          <Link className="btn sec sm" href={`/admin/cursos/${c.id}#fecha-${f.id}`}>Editar</Link>
                          <Link className="btn sec sm" href={`/admin/alumnas/nueva?fecha=${f.id}`}>Sumar alumna</Link>
                          {f.estado !== 'abierta' && <form action={cambiarEstadoFecha}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="estado" value="abierta" /><button className="btn ok sm" type="submit">Publicar</button></form>}
                          {f.estado === 'abierta' && <form action={cambiarEstadoFecha}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="estado" value="cerrada" /><button className="btn bad sm" type="submit">Cerrar</button></form>}
                          <form action={duplicarFecha}><input type="hidden" name="id" value={f.id} /><button className="btn sec sm" type="submit">Duplicar</button></form>
                        </div></td>}
                      </tr>
                    ))}</tbody>
                  </table></div>
                )}
            </section>
          );
        })}
      </div>
    </>
  );
}
