import { createHash, timingSafeEqual } from 'node:crypto';
import { fechas } from './fecha.mjs';

const hash = (texto) => createHash('sha256').update(texto).digest();
const json = (datos, status = 200) => Response.json(datos, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});

export function crearServicio(dias, almacen, clave, reloj = () => new Date()) {
  return async (request) => {
    const { fecha, hoy, ultimo } = fechas(reloj());
    const url = new URL(request.url);
    const dia = Number(url.searchParams.get('dia'));
    if (request.method === 'GET' && !url.searchParams.has('dia')) return json({ fecha, hoy, ultimo });
    if (!['GET', 'POST'].includes(request.method)) return json({ error: 'Método no permitido.' }, 405);
    if (!Number.isInteger(dia) || dia < 1 || dia > ultimo || !Object.hasOwn(dias, dia)) {
      return json({ error: 'Esta puerta todavía está cerrada.' }, 404);
    }
    try {
      if (request.method === 'GET') {
        const guardada = await almacen().get('dia-' + dia, { type: 'json' });
        return json({ ...dias[dia], carta: guardada?.carta ?? dias[dia].carta });
      }
      if (!clave || clave.length < 10) return json({ error: 'Configura CASITA_CLAVE en Netlify para publicar.' }, 503);
      const origen = request.headers.get('origin');
      if (origen && origen !== url.origin) return json({ error: 'Origen no permitido.' }, 403);
      if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'Formato incorrecto.' }, 415);
      const texto = await request.text();
      if (new TextEncoder().encode(texto).length > 50000) return json({ error: 'La carta es demasiado larga.' }, 413);
      let datos;
      try { datos = JSON.parse(texto); } catch { return json({ error: 'Formato incorrecto.' }, 400); }
      if (typeof datos?.clave !== 'string' || !timingSafeEqual(hash(datos.clave), hash(clave))) {
        return json({ error: 'La contraseña no coincide.' }, 401);
      }
      const carta = typeof datos.carta === 'string' ? datos.carta.trim() : '';
      if (!carta || carta.length > 10000) return json({ error: 'Escribe una carta de 1 a 10.000 caracteres.' }, 400);
      await almacen().setJSON('dia-' + dia, { carta });
      return json({ publicado: true });
    } catch {
      return json({ error: 'El guardado en línea no está disponible en este momento.' }, 503);
    }
  };
}
