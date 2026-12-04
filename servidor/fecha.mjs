const reloj = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit'
});

export function fechas(ahora = new Date()) {
  const partes = Object.fromEntries(reloj.formatToParts(ahora).map(({ type, value }) => [type, value]));
  const fecha = partes.year + '-' + partes.month + '-' + partes.day;
  const ultimo = fecha < '2026-12-01' ? 0 : fecha > '2026-12-24' ? 24 : Number(partes.day);
  return { fecha, ultimo, hoy: fecha >= '2026-12-01' && fecha <= '2026-12-24' ? ultimo : 0 };
}
