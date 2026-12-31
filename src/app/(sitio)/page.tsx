import { getAjustesPublicos, getCatalogo } from '@/lib/catalogo';
import { Movimiento } from '@/components/sitio/Movimiento';
import { Cursos, Portada, Preguntas, Regalo, Resenas, Sobre } from '@/components/sitio/secciones';

export default async function Inicio() {
  const [catalogo, aj] = await Promise.all([getCatalogo(), getAjustesPublicos()]);
  return (
    <main>
      <Portada catalogo={catalogo} />
      <Cursos catalogo={catalogo} />
      <Sobre />
      <Resenas aj={aj} />
      <Regalo catalogo={catalogo} />
      <Preguntas />
      <Movimiento />
    </main>
  );
}
