// Horario del local en hora de Rosario. Lo usan index.html y links.html.
const ABRE = 9 * 60, CIERRA = 19 * 60 + 30, DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const enRosario = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); return new Date(+p.year, p.month - 1, +p.day, +p.hour, +p.minute); };
export const cierra = d => d.getDay() === 0 || (d.getMonth() === 11 && d.getDate() === 25) || (d.getMonth() === 0 && d.getDate() === 1);
export function estadoLocal(a = enRosario()) {
  const m = a.getHours() * 60 + a.getMinutes();
  if (!cierra(a) && m >= ABRE && m < CIERRA) return { abierto: true, texto: 'Abierto hasta las 19:30' };
  if (!cierra(a) && m < ABRE) return { abierto: false, texto: 'Abre hoy a las 9' };
  const d = new Date(a); let n = 0; do { d.setDate(d.getDate() + 1); n++; } while (cierra(d));
  return { abierto: false, texto: `Abre ${n === 1 ? 'mañana' : 'el ' + DIAS[d.getDay()]} a las 9` };
}
export function mostrarEstado(e) { const pintar = () => { const { abierto, texto } = estadoLocal(); e.classList.toggle('no', !abierto); e.querySelector('span').textContent = texto; }; pintar(); setInterval(pintar, 6e4); }
