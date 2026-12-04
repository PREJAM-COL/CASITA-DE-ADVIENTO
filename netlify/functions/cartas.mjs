import { getStore } from '@netlify/blobs';
import dias from '../../servidor/dias.json' with { type: 'json' };
import { crearServicio } from '../../servidor/cartas.mjs';

export default crearServicio(
  dias,
  () => getStore({ name: 'cartas-de-diciembre', consistency: 'strong' }),
  process.env.CASITA_CLAVE
);
