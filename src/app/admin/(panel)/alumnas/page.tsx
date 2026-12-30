import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { leerHistorial } from '@/lib/alumnas';
import { adminActual } from '@/lib/auth';
import { fechaLarga, ymdAR } from '@/lib/format';
import { agruparPersonas, datosPersona } from '@/lib/personas';
import { Aviso, Titulo } from '../../componentes';
import { ListaAlumnas, type Alumna } from './ListaAlumnas';

export const metadata = { title: 'Alumnas' };

export default function Alumnas(props: PageProps<'/admin/alumnas'>) {
  return <Suspense fallback={<p className="empty">Cargando…</p>}><Contenido {...props} /></Suspense>;
}

async function Contenido({ searchParams }: PageProps<'/admin/alumnas'>) {
  await connection();
  const [sp, admin, filas] = await Promise.all([searchParams, adminActual(), leerHistorial()]);
  const ahora = new Date();
  const alumnas: Alumna[] = agruparPersonas(filas).flatMap((g) => {
    const suyas = g.filter((r) => r.estado === 'confirmada').sort((a, b) => +new Date(b.inicio ?? b.created_at) - +new Date(a.inicio ?? a.created_at));
    if (!suyas.length) return []; // reservó pero nunca confirmó: está en Reservas
    const dia = (r: (typeof suyas)[number]) => new Date(r.inicio ?? r.created_at);
    const hechos = suyas.filter((r) => dia(r) <= ahora);
    return [{
      id: suyas[0].id, ...datosPersona(g),
      hechos: hechos.map((r) => ({ curso: r.corto, anio: ymdAR(dia(r)).slice(0, 4) })),
      anotada: suyas.filter((r) => dia(r) > ahora).map((r) => r.corto),
      ultimo: hechos.length ? `${fechaLarga(dia(hechos[0]).toISOString()).toLowerCase()} de ${ymdAR(dia(hechos[0])).slice(0, 4)}` : '',
      pagado: suyas.reduce((s, r) => s + r.monto_pagado, 0),
      debe: suyas.reduce((s, r) => s + Math.max(0, r.monto_total - r.monto_pagado), 0),
    }];
  }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  return (
    <>
      <Titulo titulo="Alumnas" sub="Cada persona con los cursos que hizo, haya comprado por la web o por afuera.">
        {admin?.rol === 'admin' && <Link className="btn" href="/admin/alumnas/nueva">+ Sumar alumna a mano</Link>}
      </Titulo>
      <Aviso ok={sp.ok === 'borrada' ? 'borrada' : undefined} />
      {alumnas.length ? <ListaAlumnas alumnas={alumnas} /> : <p className="empty">Todavía no hay alumnas confirmadas.</p>}
    </>
  );
}
