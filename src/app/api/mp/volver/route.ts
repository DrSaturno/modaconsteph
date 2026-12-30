import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { obtenerPago } from '@/lib/mp';
import { conciliarPago, confirmarConMP } from '@/lib/reservas';

/** La alumna vuelve de Mercado Pago. Si ya pagó, se confirma acá mismo sin esperar al aviso, y se la lleva a su reserva. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const codigo = (url.searchParams.get('c') ?? '').toUpperCase();
  const pagoId = url.searchParams.get('payment_id') ?? url.searchParams.get('collection_id');
  const destino = new URL(`/reserva/${encodeURIComponent(codigo)}`, req.url);
  if (/^MCS-[A-Z0-9]{6}$/.test(codigo)) {
    let listo = false;
    if (pagoId && /^\d+$/.test(pagoId)) {
      try {
        const pago = await obtenerPago(pagoId);
        if (pago.external_reference === codigo) listo = ['confirmada', 'ya_confirmada'].includes(await confirmarConMP(pago));
      } catch (e) {
        console.error('Vuelta de Mercado Pago', e);
      }
    }
    if (!listo) await conciliarPago(codigo);
    revalidateTag('catalogo', 'max');
  }
  return NextResponse.redirect(destino);
}
