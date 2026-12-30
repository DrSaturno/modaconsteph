import { revalidateTag } from 'next/cache';
import { firmaValida, obtenerPago } from '@/lib/mp';
import { confirmarConMP } from '@/lib/reservas';

/** Mercado Pago avisa acá cada vez que un pago cambia. Se confirma consultando el pago a Mercado Pago, nunca por lo que diga el aviso. */
export async function POST(req: Request) {
  const url = new URL(req.url);
  let id = url.searchParams.get('data.id') ?? url.searchParams.get('id');
  let tipo = url.searchParams.get('type') ?? url.searchParams.get('topic');
  if (!id) {
    const cuerpo = (await req.json().catch(() => null)) as { type?: string; data?: { id?: string | number } } | null;
    id = cuerpo?.data?.id != null ? String(cuerpo.data.id) : null;
    tipo = tipo ?? cuerpo?.type ?? null;
  }
  if (!id || (tipo && tipo !== 'payment')) return new Response('ignorado', { status: 200 });
  if (!firmaValida(req.headers, id)) {
    console.error(`Aviso de Mercado Pago con firma inválida (pago ${String(id).slice(0, 30)}). Si se repite, MP_WEBHOOK_SECRET no coincide con la clave del panel de Mercado Pago.`);
    return new Response('firma inválida', { status: 401 });
  }

  try {
    const res = await confirmarConMP(await obtenerPago(id));
    revalidateTag('catalogo', 'max');
    return new Response(res, { status: 200 });
  } catch (e) {
    console.error('Aviso de Mercado Pago', e);
    return new Response('error', { status: 500 }); // Mercado Pago reintenta
  }
}
