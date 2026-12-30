import 'server-only';
import crypto from 'node:crypto';

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** Código de reserva: MCS- y 6 letras o números que no se confunden entre sí. */
export const generarCodigo = () => 'MCS-' + Array.from({ length: 6 }, () => ALFABETO[crypto.randomInt(ALFABETO.length)]).join('');
