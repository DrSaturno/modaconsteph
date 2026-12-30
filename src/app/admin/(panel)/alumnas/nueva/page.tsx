import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { requerirAdmin } from '@/lib/auth';
import { reservasDePersona } from '@/lib/alumnas';
import { query } from '@/lib/db';
import { etiquetaFecha, precioEfectivo, ymdAR } from '@/lib/format';
import { datosPersona } from '@/lib/personas';
import { Titulo } from '../../../componentes';
import { FormAlumna, type OpcionCurso } from '../FormAlumna';

export const metadata = { title: 'Sumar alumna' };

export default function Nueva(props: PageProps<'/admin/alumnas/nueva'>) {
  return <Suspense fallback={<p className="empty">Cargando…</p>}><Contenido {...props} /></Suspense>;
}

async function Contenido({ searchParams }: PageProps<'/admin/alumnas/nueva'>) {
  await connection();
  const [sp] = await Promise.all([searchParams, requerirAdmin({ soloAdmin: true })]);
  const [cursos, fechas] = await Promise.all([
    query(`select * from cursos where kind <> 'regalo' order by activo desc, orden, nombre`),
    query(`select * from fechas_cupo order by inicio`),
  ]);
  const ahora = new Date();
  const opciones: OpcionCurso[] = cursos.map((c) => {
    const fs = fechas.filter((f) => f.curso_id === c.id).map((f) => {
      const futura = new Date(f.inicio) > ahora;
      const anio = futura ? '' : ` de ${ymdAR(f.inicio).slice(0, 4)}`;
      return {
        id: f.id as string, futura, libres: Number(f.libres), precio: precioEfectivo(c as Parameters<typeof precioEfectivo>[0], f as unknown as Parameters<typeof precioEfectivo>[1], ahora).precio,
        etiqueta: `${etiquetaFecha({ inicio: new Date(f.inicio).toISOString(), otrasClases: f.otras_clases })}${anio}${f.hora ? ` · ${f.hora}` : ''}`,
      };
    });
    return { id: c.id, nombre: c.nombre, fechas: [...fs.filter((f) => f.futura), ...fs.filter((f) => !f.futura).reverse()] };
  });
  const elegida = fechas.find((f) => f.id === sp.fecha);
  const persona = typeof sp.de === 'string' ? await reservasDePersona(sp.de) : null;

  return (
    <>
      <Titulo titulo="Sumar alumna" sub="Para quienes te compran por WhatsApp, Instagram o en persona. Ocupan su lugar igual que las de la web.">
        <Link className="btn sec sm" href="/admin/alumnas">Ver alumnas</Link>
      </Titulo>
      <FormAlumna key={`${sp.fecha ?? ''}-${sp.de ?? ''}`} cursos={opciones} inicial={{ cursoId: elegida?.curso_id ?? '', fechaId: elegida?.id ?? '', ...(persona ? datosPersona(persona) : { nombre: '', email: '', tel: '' }) }} />
    </>
  );
}
