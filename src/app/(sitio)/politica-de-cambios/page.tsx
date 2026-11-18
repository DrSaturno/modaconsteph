import type { Metadata } from 'next';
import { PaginaLegal } from '@/components/sitio/Legal';
import { getAjustesPublicos } from '@/lib/catalogo';

export const metadata: Metadata = {
  title: 'Política de cambios y cancelaciones',
  description: 'Cómo reprogramar o cancelar una clase, un taller o una sesión de Moda con Steph.',
  alternates: { canonical: '/politica-de-cambios' },
};

/** El texto sale de Ajustes del panel ("Política de cambios y cancelaciones"), así Steph lo cambia sin tocar la web. */
export default async function PoliticaCambios() {
  const aj = await getAjustesPublicos();
  const parrafos = (aj.politicaCambios || '').split(/\n+/).map((p) => p.trim()).filter(Boolean);
  return (
    <PaginaLegal titulo="Política de cambios y cancelaciones" intro="Sabemos que pueden surgir imprevistos. Acá te contamos cómo cambiar tu fecha y qué pasa si no podés venir.">
      {parrafos.length > 0
        ? parrafos.map((p, i) => <p key={i}>{p}</p>)
        : (
          <>
            <p>Si necesitás cambiar tu fecha, podés solicitar una única reprogramación avisándonos con al menos 48 horas de anticipación, sujeta a disponibilidad.</p>
            <p>Las cancelaciones fuera de ese plazo y las inasistencias no permiten reprogramar ni solicitar reintegros, sin perjuicio de tus derechos como consumidor.</p>
          </>
        )}
    </PaginaLegal>
  );
}
