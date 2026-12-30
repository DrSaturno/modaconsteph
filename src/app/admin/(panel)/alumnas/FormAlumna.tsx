'use client';

import { useState, useTransition } from 'react';
import { sumarAlumna, type Estado } from '../../actions';

export type OpcionFecha = { id: string; etiqueta: string; futura: boolean; libres: number; precio: number | null };
export type OpcionCurso = { id: string; nombre: string; fechas: OpcionFecha[] };
type Inicial = { cursoId: string; fechaId: string; nombre: string; email: string; tel: string };

const OTRO = 'otro', OTRA = 'otra';

export function FormAlumna({ cursos, inicial }: { cursos: OpcionCurso[]; inicial: Inicial }) {
  const [curso, setCurso] = useState(inicial.cursoId);
  const [fecha, setFecha] = useState(inicial.fechaId);
  const [dia, setDia] = useState('');
  const [precio, setPrecio] = useState<string | null>(null); // null = el de la fecha elegida
  const [pago, setPago] = useState('total');
  const [persona, setPersona] = useState({ nombre: inicial.nombre, email: inicial.email, tel: inicial.tel });
  const [res, setRes] = useState<Estado>({});
  const [vuelta, setVuelta] = useState(0);
  const [pendiente, empezar] = useTransition();

  const c = cursos.find((x) => x.id === curso);
  const f = c?.fechas.find((x) => x.id === fecha);
  const nuevaFecha = curso === OTRO || fecha === OTRA || (!!c && !c.fechas.length);
  const futura = f ? f.futura : nuevaFecha && !!dia && dia > new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
  const valorPrecio = precio ?? (f?.precio != null ? String(f.precio) : '');
  const cambiar = (k: keyof typeof persona) => (e: { target: { value: string } }) => setPersona({ ...persona, [k]: e.target.value });
  const grupo = (futuras: boolean, titulo: string) => {
    const fs = c?.fechas.filter((x) => x.futura === futuras) ?? [];
    return fs.length ? <optgroup label={titulo}>{fs.map((x) => <option key={x.id} value={x.id}>{x.etiqueta}{futuras && x.libres === 0 ? ' · completa' : ''}</option>)}</optgroup> : null;
  };

  return (
    <form
      className="card"
      style={{ maxWidth: 860 }}
      onSubmit={(ev) => {
        ev.preventDefault();
        const datos = new FormData(ev.currentTarget);
        empezar(async () => {
          const r = await sumarAlumna({}, datos);
          setRes(r);
          window.scrollTo({ top: 0 });
          if (r.ok) { setPersona({ nombre: '', email: '', tel: '' }); setPago('total'); setVuelta((v) => v + 1); } // el curso y la fecha quedan, para seguir con el resto del grupo
        });
      }}
    >
      {res.error && <p className="msg err" role="alert">{res.error}</p>}
      {res.ok && <p className="msg ok" role="status">{res.ok} Podés sumar otra a la misma fecha.</p>}

      <fieldset className="fs">
        <h3>A qué curso</h3><small>Puede ser una fecha que viene o un curso que ya diste.</small>
        <div className="row2">
          <div className="f"><label htmlFor="curso">Curso</label>
            <select id="curso" name="curso" required value={curso} onChange={(e) => { setCurso(e.target.value); setFecha(''); setPrecio(null); }}>
              <option value="">Elegí el curso</option>
              {cursos.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
              <option value={OTRO}>Otro que no está en la lista</option>
            </select></div>
          {curso === OTRO && <div className="f"><label htmlFor="curso_nuevo">Nombre del curso</label><input id="curso_nuevo" name="curso_nuevo" required /><small>Queda oculto: sirve para el historial y no se ve en la web.</small></div>}
          {c && c.fechas.length > 0 && <div className="f"><label htmlFor="fecha">Fecha</label>
            <select id="fecha" name="fecha" required value={fecha} onChange={(e) => { setFecha(e.target.value); setPrecio(null); }}>
              <option value="">Elegí la fecha</option>
              {grupo(true, 'Próximas')}
              <option value={OTRA}>Otra fecha que no está cargada</option>
              {grupo(false, 'Ya pasaron')}
            </select></div>}
        </div>
        {nuevaFecha && <div className="row2">
          <div className="f"><label htmlFor="dia">Qué día</label><input id="dia" name="dia" type="date" required value={dia} onChange={(e) => setDia(e.target.value)} /></div>
          <div className="f"><label htmlFor="horario">Horario{futura ? '' : ' (opcional)'}</label><input id="horario" name="horario" placeholder="11:00 a 13:30" required={futura} /></div>
        </div>}
        {f?.futura && f.libres === 0 && <label className="chk"><input type="checkbox" name="aunque_completa" /> Sumarla aunque no queden lugares</label>}
      </fieldset>

      <fieldset className="fs">
        <h3>Quién es</h3><small>El WhatsApp o el email sirven para reconocerla si vuelve a hacer otro curso.</small>
        <div className="f"><label htmlFor="nombre">Nombre y apellido</label><input id="nombre" name="nombre" required value={persona.nombre} onChange={cambiar('nombre')} autoComplete="off" /></div>
        <div className="row2">
          <div className="f"><label htmlFor="tel">WhatsApp</label><input id="tel" name="tel" inputMode="tel" placeholder="11 2345 6789" value={persona.tel} onChange={cambiar('tel')} autoComplete="off" /></div>
          <div className="f"><label htmlFor="email">Email</label><input id="email" name="email" type="email" value={persona.email} onChange={cambiar('email')} autoComplete="off" /></div>
        </div>
      </fieldset>

      <fieldset className="fs">
        <h3>La venta</h3><small>Con esto se arma lo cobrado y lo que falta cobrar.</small>
        <div className="row3">
          <div className="f"><label htmlFor="precio">Precio acordado</label><input id="precio" name="precio" inputMode="numeric" value={valorPrecio} onChange={(e) => setPrecio(e.target.value)} placeholder="Si no te acordás, dejalo vacío" /></div>
          <div className="f"><label htmlFor="pago">Cuánto pagó</label>
            <select id="pago" name="pago" value={pago} onChange={(e) => setPago(e.target.value)}><option value="total">Todo</option><option value="sena">Una seña</option><option value="nada">Todavía nada</option></select></div>
          {pago === 'sena' && <div className="f"><label htmlFor="sena">Seña que pagó</label><input id="sena" name="sena" inputMode="numeric" required /></div>}
        </div>
        <div className="row3">
          <div className="f"><label htmlFor="metodo">Cómo paga</label>
            <select id="metodo" name="metodo" defaultValue="transferencia"><option value="transferencia">Transferencia</option><option value="efectivo">Efectivo</option><option value="mp">Mercado Pago</option><option value="otro">Otro medio</option></select></div>
          <div className="f"><label htmlFor="origen">Por dónde la vendiste</label>
            <select id="origen" name="origen" defaultValue="whatsapp"><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option><option value="persona">En persona</option><option value="otro">Otro</option></select></div>
        </div>
        <div className="f" key={vuelta}><label htmlFor="notas">Nota (opcional)</label><input id="notas" name="notas" /></div>
      </fieldset>

      {futura && persona.email && <label className="chk"><input type="checkbox" name="avisar" /> <span>Mandarle por mail la confirmación ahora, y los recordatorios antes de la clase</span></label>}
      <button className="btn" type="submit" disabled={pendiente}>{pendiente ? 'Guardando…' : 'Sumar alumna'}</button>
    </form>
  );
}
