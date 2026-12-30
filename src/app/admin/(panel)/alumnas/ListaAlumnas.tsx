'use client';

import { useState } from 'react';
import Link from 'next/link';
import { peso } from '@/lib/format';
import { normalizar } from '@/lib/personas';

export type Alumna = { id: string; nombre: string; email: string; tel: string; hechos: { curso: string; anio: string }[]; anotada: string[]; ultimo: string; pagado: number; debe: number };

export function ListaAlumnas({ alumnas }: { alumnas: Alumna[] }) {
  const [busca, setBusca] = useState('');
  const [curso, setCurso] = useState('');
  const [anio, setAnio] = useState('');
  const cursos = [...new Set(alumnas.flatMap((a) => a.hechos.map((h) => h.curso)))].sort((a, b) => a.localeCompare(b, 'es'));
  const anios = [...new Set(alumnas.flatMap((a) => a.hechos.map((h) => h.anio)))].sort().reverse();
  const q = normalizar(busca), digitos = busca.replace(/\D/g, '');
  const filas = alumnas.filter((a) =>
    (!q || q.split(' ').every((p) => normalizar(`${a.nombre} ${a.email}`).includes(p)) || (digitos.length >= 4 && a.tel.replace(/\D/g, '').includes(digitos)))
    && ((!curso && !anio) || a.hechos.some((h) => (!curso || h.curso === curso) && (!anio || h.anio === anio))));

  return (
    <div className="card">
      <div className="row3">
        <div className="f"><label htmlFor="busca">Buscar</label><input id="busca" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nombre, email o WhatsApp" autoComplete="off" /></div>
        <div className="f"><label htmlFor="f-curso">Hizo el curso</label><select id="f-curso" value={curso} onChange={(e) => setCurso(e.target.value)}><option value="">Cualquiera</option>{cursos.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="f"><label htmlFor="f-anio">En el año</label><select id="f-anio" value={anio} onChange={(e) => setAnio(e.target.value)}><option value="">Todos</option>{anios.map((a) => <option key={a}>{a}</option>)}</select></div>
      </div>
      <p style={{ margin: '0 0 10px', color: 'var(--muted)' }} role="status">{filas.length === 1 ? '1 alumna' : `${filas.length} alumnas`}</p>
      {filas.length === 0 ? <p className="empty">Nadie coincide con esa búsqueda.</p> : (
        <div className="tablewrap"><table>
          <thead><tr><th>Alumna</th><th>Cursos que hizo</th><th>Próximos</th><th>Pagó en total</th></tr></thead>
          <tbody>{filas.map((a) => (
            <tr key={a.id}>
              <td><b><Link href={`/admin/alumnas/${a.id}`}>{a.nombre}</Link></b><small>{a.tel}</small><small>{a.email}</small></td>
              <td>{a.hechos.length ? <>{a.hechos.length === 1 ? '1 curso' : `${a.hechos.length} cursos`}<small>{[...new Set(a.hechos.map((h) => h.curso))].join(' · ')}</small><small>Último: {a.ultimo}</small></> : '–'}</td>
              <td>{a.anotada.length ? a.anotada.join(' · ') : '–'}</td>
              <td>{peso(a.pagado)}{a.debe > 0 && <small>Debe {peso(a.debe)}</small>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  );
}
