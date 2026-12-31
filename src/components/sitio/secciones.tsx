import Image from 'next/image';
import Link from 'next/link';
import { propsAfiche } from '@/lib/afiche';
import { propsCaratula } from '@/lib/caratula';
import { cuposTexto, etiquetaFecha, partes, ymdAR } from '@/lib/format';
import { nombreProlijo } from '@/lib/palabra';
import { POLITICA, PREGUNTAS, RESENAS } from '@/lib/contenido';
import type { AjustesPublicos, Curso, Fecha } from '@/lib/tipos';
import { Afiche } from '../Afiche';
import { Caratula } from '../Caratula';
import { Boletin } from './Boletin';
import { FotosCursos } from './FotosCursos';
import { Menu } from './Menu';
import { Pliego } from './Pliego';
import { ReservarBtn } from './Reservas';

export type ConFecha = { curso: Curso; fecha: Fecha };

/** Todas las fechas abiertas de cursos grupales, de la más próxima a la más lejana. */
export function fechasGrupales(catalogo: Curso[]): ConFecha[] {
  return catalogo
    .filter((c) => c.kind === 'fecha')
    .flatMap((curso) => curso.fechas.map((fecha) => ({ curso, fecha })))
    .sort((a, b) => a.fecha.inicio.localeCompare(b.fecha.inicio));
}

/* ---------- Cabecera, pie y barra del celular ---------- */

export function Cabecera() {
  const links = [['#fechas', 'Fechas'], ['#cursos', 'Cursos'], ['#regalo', 'Regalá'], ['#steph', 'Sobre Steph'], ['#faq', 'Preguntas']];
  return (
    <header className="top">
      <div className="top-in">
        <Link className="logo" href="/" aria-label="Moda con Steph, inicio"><Image src="/img/logo-rosa.png" alt="Moda con Steph" width={84} height={60} style={{ height: 60, width: 'auto' }} priority /></Link>
        <nav aria-label="Principal">{links.map(([h, t]) => <Link key={h} href={`/${h}`}>{t}</Link>)}</nav>
        <div className="top-r">
          <Link className="btn sm" href="/#fechas">Reservar</Link>
          <Menu links={links} />
        </div>
      </div>
    </header>
  );
}

export function Pie({ aj }: { aj: AjustesPublicos }) {
  return (
    <footer>
      <div className="pie">
        <div className="foot-in">
          <div>
            <Image src="/img/logo-claro.png" alt="Moda con Steph" width={101} height={72} style={{ height: 72, width: 'auto' }} />
            <p>Estudio de maquillaje e imagen personal.<br />Belgrano, CABA, a pasos de Av. Cabildo, con subte y colectivos.</p>
          </div>
          <div>
            <h4>Seguime</h4>
            {aj.instagram && <a href={`https://instagram.com/${aj.instagram.replace('@', '')}`} target="_blank" rel="noopener">Instagram</a>}
            {aj.linkResena && <a href={aj.linkResena} target="_blank" rel="noopener">Reseñas en Google</a>}
          </div>
          <div>
            <h4>Escribime</h4>
            {aj.whatsapp && <a href={`https://wa.me/${aj.whatsapp}`} target="_blank" rel="noopener">WhatsApp {aj.whatsapp.replace(/^549(\d{2})(\d{4})(\d{4})$/, '$1 $2-$3')}</a>}
            <Link href="/#faq">Preguntas frecuentes</Link>
          </div>
        </div>
        <p className="copy">
          <span>© 2026 Moda con Steph. Todos los derechos reservados.</span>
          <span className="copy-links"><Link href="/politica-de-cambios">Cambios y cancelaciones</Link><Link href="/privacidad">Política de privacidad</Link><Link href="/cookies">Política de cookies</Link></span>
        </p>
      </div>
    </footer>
  );
}

/** Logo de WhatsApp (Simple Icons, 24×24), en el color de la letra de cada botón. */
function IconoWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

/** El mensaje ya escrito le avisa a Steph desde dónde llegó la persona y de qué quiere hablar. */
const enlaceWhatsApp = (numero: string) => `https://wa.me/${numero}?text=${encodeURIComponent('Hola Steph, vi tu web y quería hacerte una consulta.')}`;

/** En la página de un curso, el botón fijo del celular reserva ese curso y no el próximo de la agenda. Tapa a la barra general (ver .sticky-curso). */
export function BarraCurso({ curso: c }: { curso: Curso }) {
  const f = c.fechas.find((x) => x.libres > 0) ?? c.fechas[0];
  const p = f && partes(f.inicio);
  const conAgenda = c.kind === 'fecha' || c.kind === 'slot';
  return (
    <div className="sticky sticky-curso">
      {!conAgenda ? <ReservarBtn slug={c.slug}>{c.kind === 'consulta' ? 'Pedir entrevista' : 'Regalar una experiencia'}</ReservarBtn>
        : f ? <ReservarBtn slug={c.slug} fechaId={f.id}>{f.libres > 0 ? `Reservar · ${p!.diaCorto} ${p!.num} ${p!.mesCorto}` : 'Lista de espera'}</ReservarBtn>
          : <a className="btn" href="#reservar">Avisarme cuando haya fecha</a>}
    </div>
  );
}

export function BarraCelular({ catalogo }: { catalogo: Curso[] }) {
  const prox = fechasGrupales(catalogo)[0];
  const p = prox && partes(prox.fecha.inicio);
  return (
    <div className="sticky">
      {prox
        ? <ReservarBtn slug={prox.curso.slug} fechaId={prox.fecha.id}>Reservar · {p!.diaCorto} {p!.num} {p!.mesCorto}</ReservarBtn>
        : <Link className="btn" href="/#fechas">Ver fechas</Link>}
    </div>
  );
}

/** Burbuja flotante de WhatsApp, en compu y en celular. */
export function BurbujaWhatsApp({ aj }: { aj: AjustesPublicos }) {
  if (!aj.whatsapp) return null;
  return (
    <a className="wa-burbuja" href={enlaceWhatsApp(aj.whatsapp)} target="_blank" rel="noopener" aria-label="Escribir por WhatsApp" data-etiqueta="Escribime por WhatsApp">
      <IconoWhatsApp />
    </a>
  );
}

/*
 * La portada es una revista: cada sección es un "pliego", foto de un lado y texto del otro, con una palabra grande de título.
 * Los precios no van acá: se ven solo en la página de cada curso y al momento de pagar.
 */

/** "Sábado 9, 16, 23 y 30 de enero · 11 a 13 h", sin el punto final que a veces queda al cargar las fechas. */
const cuando = (f: Fecha) => `${etiquetaFecha(f).replace(/\.\s*$/, '')} · ${f.hora.replaceAll(' ', '\u00a0')}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Portada: el mes y sus fechas ---------- */

export function Portada({ catalogo }: { catalogo: Curso[] }) {
  const todas = fechasGrupales(catalogo);
  const prox = todas[0];
  const mes = prox && partes(prox.fecha.inicio).mesLargo;
  const esDelMes = (x: ConFecha) => ymdAR(x.fecha.inicio).slice(0, 7) === ymdAR(prox.fecha.inicio).slice(0, 7);
  const delMes = todas.filter(esDelMes);
  const despues = todas.filter((x) => !esDelMes(x));
  const sesion = catalogo.find((c) => c.kind === 'slot');
  return (
    <Pliego
      id="fechas" lado="izq" clase="po" palabra={mes ? cap(mes) : 'Pronto'}
      foto={<Image src="/img/revista/labios.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 47vw" style={{ objectFit: 'cover', objectPosition: '40% 60%' }} loading="eager" fetchPriority="high" />}
      encima={<h1>Maquillarte sabiendo lo que hacés.</h1>}
    >
      <h2 className="pl-t">{mes ? `Fechas de ${mes}${delMes.every((x) => x.curso.tipo === 'presencial') ? ' en el estudio de Belgrano' : ''}` : 'Estamos armando el calendario'}</h2>
      {delMes.map(({ curso, fecha }) => (
        <article className="fe" key={fecha.id}>
          <b>{partes(fecha.inicio).num}</b>
          <div>
            <h3><Link href={`/cursos/${curso.slug}`}>{nombreProlijo(curso.nombre)}</Link></h3>
            <p>{cuando(fecha)}</p>
            <p>{cuposTexto(fecha.libres, fecha.cupo)}</p>
          </div>
          <ReservarBtn slug={curso.slug} fechaId={fecha.id} className="btn sm">{fecha.libres > 0 ? 'Reservar' : 'Lista de espera'}</ReservarBtn>
        </article>
      ))}
      {!prox && (
        <div className="fe-vacio">
          <p>Dejá tu mail y te avisamos apenas se abra la próxima fecha.</p>
          <Boletin origen="espera" ok="Listo, te avisamos cuando abra la próxima fecha." boton="Avisarme" />
        </div>
      )}
      {sesion && (
        <article className="fe">
          <b className="fe-1a1">1 a 1</b>
          <div><h3><Link href={`/cursos/${sesion.slug}`}>{nombreProlijo(sesion.nombre)}</Link></h3><p>{[sesion.duracion, 'el día que elijas'].filter(Boolean).join(', ')}</p></div>
          <Accion c={sesion} />
        </article>
      )}
      {despues.length > 0 && (
        <ul className="fe-despues">
          {despues.map(({ curso, fecha }) => {
            const p = partes(fecha.inicio);
            return <li key={fecha.id}><Link href={`/cursos/${curso.slug}`}>{p.num} de {p.mesLargo}: {nombreProlijo(curso.nombre)}</Link></li>;
          })}
        </ul>
      )}
    </Pliego>
  );
}

/* ---------- Cursos ---------- */

const ROTULO = { presencial: 'Presencial', online: 'Online', '1a1': '1 a 1', regalo: 'Regalo' } as const;

/** El botón de un curso: reserva si hay fecha, pide entrevista si es una consulta, y si no lleva a su página. */
function Accion({ c }: { c: Curso }) {
  const prox = c.fechas[0];
  if (c.kind === 'consulta') return <ReservarBtn slug={c.slug} className="btn sm">Pedir entrevista</ReservarBtn>;
  if (!prox) return <Link className="btn sm" href={`/cursos/${c.slug}`}>Ver detalle</Link>;
  const hayLugar = c.fechas.some((f) => f.libres > 0);
  return <ReservarBtn slug={c.slug} fechaId={(c.fechas.find((f) => f.libres > 0) ?? prox).id} className="btn sm">{hayLugar ? 'Reservar' : 'Lista de espera'}</ReservarBtn>;
}

export function Cursos({ catalogo }: { catalogo: Curso[] }) {
  const lista = catalogo.filter((c) => c.kind !== 'regalo');
  return (
    <Pliego
      id="cursos" lado="der" clase="cu" palabra="Cursos"
      foto={<FotosCursos>{lista.map((c, i) => (
        <div key={c.id} className={`cu-cara${i ? '' : ' on'}`}>
          {c.caratula.foto ? <Afiche {...propsAfiche(c)} lleno sizes="(max-width: 900px) 100vw, 50vw" /> : <Caratula {...propsCaratula(c)} sizes="60vw" />}
        </div>
      ))}</FotosCursos>}
    >
      <h2 className="pl-t">Cursos y sesiones, en grupo o a solas con Steph</h2>
      <ul className="cu-lista">
        {lista.map((c, i) => (
          <li key={c.id} data-curso={i}>
            <Link className="cu-mini" href={`/cursos/${c.slug}`} tabIndex={-1} aria-hidden="true">{c.caratula.foto ? <Afiche {...propsAfiche(c)} mini sizes="140px" /> : <Caratula {...propsCaratula(c)} sizes="92px" />}</Link>
            <div>
              <h3><Link href={`/cursos/${c.slug}`}>{nombreProlijo(c.nombre)}</Link></h3>
              <p>{c.resumen}</p>
              <p className="cu-meta">{[ROTULO[c.tipo], c.duracion].filter(Boolean).join(' · ')}</p>
            </div>
            <Accion c={c} />
          </li>
        ))}
      </ul>
    </Pliego>
  );
}

/* ---------- Resto de la portada ---------- */

export function Sobre() {
  return (
    <Pliego
      id="steph" lado="izq" clase="so" palabra="Steph"
      foto={<Image src="/img/steph-retrato.jpg" alt="Steph sonriendo, con camisa a cuadros borgoña y chaleco negro" fill sizes="(max-width: 900px) 100vw, 50vw" style={{ objectFit: 'cover', objectPosition: '50% 12%' }} />}
    >
      <h2>Productora de moda, maquilladora profesional y docente.</h2>
      <p>Durante más de 10 años trabajé en empresas multinacionales, en áreas de experiencia del cliente, comunicación y liderazgo de equipos. Hoy desarrollo mi propio espacio de imagen personal, maquillaje y formación para mujeres, donde creo y dicto propuestas sobre moda, color e imagen, enfocadas en potenciar la identidad y el estilo propio.</p>
      <ul><li>Docente en la Universidad de Palermo</li><li>Facultad de Diseño y Comunicación, UP</li></ul>
    </Pliego>
  );
}

export function Resenas({ aj }: { aj: AjustesPublicos }) {
  return (
    <section className="re" id="resenas">
      <h2>Más de 110 reseñas en Google</h2>
      <div className="re-g">{RESENAS.map((r) => <figure key={r.autora}><blockquote>“{r.texto}”</blockquote><figcaption>{r.autora}</figcaption></figure>)}</div>
      {aj.linkResena && <p><a className="lk" href={aj.linkResena} target="_blank" rel="noopener">Leer todas las reseñas</a></p>}
    </section>
  );
}

/** La gift card dibujada: tarjeta con el logo, cinta y moño. */
function TarjetaRegalo() {
  return (
    <div className="gc">
      <div className="gc-c">
        <Image src="/img/logo-rosa.png" alt="" width={160} height={114} />
        <b>Gift card</b>
        <p>Una sesión de maquillaje, color e imagen con Steph.</p>
        <dl aria-hidden="true"><span>Para</span><span>De</span></dl>
      </div>
      <svg viewBox="0 0 360 630" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        <path d="M150 0h64v630h-64z" fill="var(--borgona)" />
        <path d="M160 0h5v630h-5zM199 0h5v630h-5z" fill="var(--malva)" />
        {/* puntas */}
        <path d="M172 306 92 470l44-12 26 40 38-176z" fill="var(--borgona)" />
        <path d="m192 306 80 164-44-12-26 40-38-176z" fill="var(--borgona)" />
        <path d="M172 312 92 470l44-12 26 40 24-112z" fill="var(--malva)" opacity=".35" />
        {/* lazos */}
        <path d="M182 300C140 214 62 178 30 206c-34 30-22 150 12 172 34 20 104-22 140-78z" fill="var(--malva)" />
        <path d="M182 300c42-86 120-122 152-94 34 30 22 150-12 172-34 20-104-22-140-78z" fill="var(--malva)" />
        <path d="M182 300C146 262 92 240 70 254c-20 14-16 70 4 80 24 10 74-8 108-34z" fill="var(--borgona)" />
        <path d="M182 300c36-38 90-60 112-46 20 14 16 70-4 80-24 10-74-8-108-34z" fill="var(--borgona)" />
        {/* nudo */}
        <rect x="150" y="264" width="64" height="74" rx="20" fill="var(--malva)" />
        <path d="M168 276c-6 16-6 34 0 50M196 276c6 16 6 34 0 50" fill="none" stroke="var(--borgona)" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function Regalo({ catalogo }: { catalogo: Curso[] }) {
  const g = catalogo.find((c) => c.kind === 'regalo');
  if (!g) return null;
  return (
    <Pliego
      id="regalo" lado="der" clase="gi" palabra="Regalá"
      foto={<Image src="/img/revista/telas.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 45vw" style={{ objectFit: 'cover' }} />}
      encima={<TarjetaRegalo />}
    >
      <h2>Una experiencia para aprender, disfrutar y recordar.</h2>
      <p>Ideal para cumpleaños, aniversarios o simplemente para sorprender a alguien con un momento único.</p>
      <ul><li>La recibe por mail, con tu mensaje.</li><li>Vos elegís cuándo se la enviamos.</li><li>Quien la recibe elige su fecha cuando quiera.</li></ul>
      <div className="gi-b"><ReservarBtn slug={g.slug}>Regalar una experiencia</ReservarBtn><Link className="lk" href={`/cursos/${g.slug}`}>Ver detalle</Link></div>
    </Pliego>
  );
}

export function Preguntas() {
  return (
    <Pliego
      id="faq" lado="izq" clase="du" palabra="Dudas"
      encima={(
        <div className="du-n"><h2>Enterate primero de las fechas nuevas</h2><p>Y recibí consejos de color y maquillaje.</p>
          <Boletin origen="web" ok="Listo, ya estás en la lista." boton="Sumarme" /></div>
      )}
    >
      <h2 className="pl-t">Antes de reservar</h2>
      <div className="acc">{PREGUNTAS.map((x, n) => <details key={x.q} open={n === 0}><summary>{x.q}</summary>{x.a.map((p, i) => <p key={i}>{p === POLITICA ? <>Podés consultar todos los detalles en nuestra <Link href="/politica-de-cambios">Política de cambios y cancelaciones</Link>.</> : p}</p>)}</details>)}</div>
    </Pliego>
  );
}
