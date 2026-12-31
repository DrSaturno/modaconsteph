import type { Metadata } from 'next';
import Link from 'next/link';
import { CopiarLink } from '@/components/CopiarLink';
import { siteUrl } from '@/lib/ajustes';
import { notFound } from 'next/navigation';
import { getAjustesPublicos, getCurso, getSlugs } from '@/lib/catalogo';
import { propsAfiche } from '@/lib/afiche';
import { huellaCaratula, propsCaratula } from '@/lib/caratula';
import { cuposTexto, etiquetaFecha, peso } from '@/lib/format';
import { Afiche } from '@/components/Afiche';
import { Caratula } from '@/components/Caratula';
import { nombreProlijo, palabraCurso } from '@/lib/palabra';
import { Boletin } from '@/components/sitio/Boletin';
import { Movimiento } from '@/components/sitio/Movimiento';
import { Pliego } from '@/components/sitio/Pliego';
import { VerCurso } from '@/components/sitio/Rastreo';
import { Lugares, ReservarBtn } from '@/components/sitio/Reservas';
import { BarraCurso } from '@/components/sitio/secciones';

// Los cursos conocidos salen prearmados (generateStaticParams); uno que no existe tiene que dar 404 de verdad,
// así que acá se prefiere una respuesta correcta antes que una navegación "instantánea" con la página vacía.
export const instant = false;

export async function generateStaticParams() {
  return (await getSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/cursos/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCurso(slug);
  if (!c) return {};
  // la imagen que se ve al compartir el link es la carátula del curso (ver ./compartir)
  const imagen = { url: `/cursos/${slug}/compartir?v=${huellaCaratula(propsCaratula(c), c.caratula.foto ? propsAfiche(c) : null)}`, width: 1200, height: 630, alt: c.nombre };
  return {
    title: c.nombre, description: c.resumen,
    openGraph: { title: c.nombre, description: c.resumen, images: [imagen] },
    twitter: { card: 'summary_large_image', title: c.nombre, description: c.resumen, images: [imagen.url] },
  };
}

export default async function FichaCurso({ params }: PageProps<'/cursos/[slug]'>) {
  const { slug } = await params;
  const [c, aj] = await Promise.all([getCurso(slug), getAjustesPublicos()]);
  if (!c) notFound(); // se decide antes de enviar nada, así Google recibe un 404 de verdad
  const rotulo = { presencial: 'Presencial', online: 'Online', '1a1': '1 a 1', regalo: 'Regalo' }[c.tipo];
  const grupal = c.kind === 'fecha';
  const cara = propsCaratula(c);
  if (c.kind === 'regalo' && !cara.foto) cara.foto = 'telas'; // la misma tela que la sección "Regalá" de la portada
  // el único lugar de la web, además del pago, donde se muestra el precio
  const precio = c.fechas[0]?.precio ?? c.precio;
  const lista = c.fechas[0] ? c.fechas[0].precioLista : c.precioLista;
  return (
    <main>
      <VerCurso slug={c.slug} nombre={c.nombre} tipo={c.tipo} precio={c.fechas[0]?.precio ?? c.precio} />
      <Pliego
        lado="izq" clase="fi" palabra={c.caratula.foto && c.kind !== 'regalo' ? propsAfiche(c).palabra : palabraCurso(c)}
        foto={c.caratula.foto && c.kind !== 'regalo' ? <Afiche {...propsAfiche(c)} lleno sizes="(max-width: 900px) 100vw, 50vw" prioridad /> : <Caratula {...cara} sizes="(max-width: 900px) 100vw, 55vw" prioridad />}
      >
        <p className="crumb"><Link href="/#cursos">Todos los cursos</Link> · {rotulo}</p>
        <h1>{nombreProlijo(c.nombre)}</h1>
        <p className="lead">{c.resumen}</p>
        <div className="fi-b"><a className="btn" href="#reservar">{c.kind === 'consulta' ? 'Pedir entrevista' : grupal || c.fechas.length ? 'Ver fechas y precio' : 'Ver precio'}</a><CopiarLink url={`${siteUrl()}/cursos/${c.slug}`} titulo={c.nombre} className="btn ghost" /></div>
      </Pliego>
      <section className="pagina">
        <div className="ficha">
          <div>
            <h2>De qué se trata</h2>
            <p>{c.descripcion || c.resumen}</p>
            {c.paraQuien && <><h2>Para quién es</h2><p>{c.paraQuien}</p></>}
            {c.incluye.length > 0 && <><h2>Qué incluye</h2><ul>{c.incluye.map((i) => <li key={i}>{i}</li>)}</ul></>}
            {c.programa.length > 0 && <><h2>Programa</h2><ul>{c.programa.map((i) => <li key={i}>{i}</li>)}</ul></>}
            <h2>Cómo es</h2>
            <ul><li>Duración: {c.duracion}</li><li>Dónde: {c.lugar}</li>{c.queTraer && <li>Qué traer: {c.queTraer}</li>}</ul>
            {aj.politicaCambios && <><h2>Cambios y cancelaciones</h2><p>{aj.politicaCambios}</p></>}
          </div>
          <aside className="ficha-lado" id="reservar" aria-label="Reservar">
            <div className="lado-card">
              <h3>{c.kind === 'consulta' ? 'Empezá con una entrevista' : c.kind === 'regalo' ? 'Regalá esta experiencia' : 'Reservá tu lugar'}</h3>
              {precio && <p className="lado-precio">{lista && <s>{peso(lista)}</s>}<b>{peso(precio)}</b></p>}
              {grupal || c.kind === 'slot' ? (
                c.fechas.length ? (
                  <>
                    {c.fechas.map((f) => (
                      <div className="lado-fecha" key={f.id}>
                        <b>{etiquetaFecha(f)}</b>
                        <small>{f.hora}</small>
                        {c.kind === 'fecha' && <><Lugares total={f.cupo} libres={f.libres} /><small>{cuposTexto(f.libres, f.cupo)}</small></>}
                        <ReservarBtn slug={c.slug} fechaId={f.id} className="btn dark sm">{f.libres > 0 ? 'Reservar' : 'Lista de espera'}</ReservarBtn>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <p style={{ color: 'var(--suave)', fontSize: 15 }}>Por ahora no hay fechas abiertas. Dejá tu mail y te avisamos apenas se abra la próxima.</p>
                    <Boletin origen="espera" ok="Listo, te avisamos cuando abra la próxima fecha." boton="Avisarme" />
                  </>
                )
              ) : (
                <ReservarBtn slug={c.slug} className="btn dark">{c.kind === 'consulta' ? 'Pedir entrevista' : 'Regalar una experiencia'}</ReservarBtn>
              )}
            </div>
            {aj.whatsapp && <a className="btn ghost" href={`https://wa.me/${aj.whatsapp}`} target="_blank" rel="noopener">¿Dudas? Escribime por WhatsApp</a>}
          </aside>
        </div>
      </section>
      <BarraCurso curso={c} />
      <Movimiento />
    </main>
  );
}
