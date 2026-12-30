import { esFotoSubida } from '@/lib/caratula';
import { leerFoto } from '@/lib/fotos';

/** Una foto subida por Steph. Cada una tiene su propia dirección y no cambia nunca: se puede guardar para siempre. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const foto = esFotoSubida(id) ? await leerFoto(id) : null;
  if (!foto) return new Response('No existe esa foto', { status: 404 });
  return new Response(new Uint8Array(foto), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
