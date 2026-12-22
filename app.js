import { PRODUCTOS, IDEAS } from './productos.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pesos = n => '$\u00a0' + n.toLocaleString('es-AR');
const sin = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const guardar = (k, v) => { try { localStorage.setItem('ilcane-' + k, JSON.stringify(v)); } catch {} };
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('ilcane-' + k)) ?? d; } catch { return d; } };
const porId = new Map(PRODUCTOS.map(p => [p.id, p])), precio = p => (p.v ? 'Desde ' : '') + pesos(p.p), img = p => `img/p${p.id}.webp`;
const el = (t, o = {}, ...h) => { const e = Object.assign(document.createElement(t), o); e.append(...h); return e; };
const ico = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS(s.namespaceURI, 'use'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + n); s.append(u); return s; };
const transicion = f => document.startViewTransition && !reducido ? document.startViewTransition(f) : (f(), null);

/* ---------- horario de Rosario ---------- */
const enRosario = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); return new Date(+p.year, p.month - 1, +p.day, +p.hour, +p.minute); };
function estado() { const a = enRosario(), m = a.getHours() * 60 + a.getMinutes(), hab = a.getDay() !== 0, si = hab && m >= 540 && m < 1170; const e = $('#abierto'); e.classList.toggle('no', !si);
  const manana = a.getDay() === 6 || !hab ? 'el lunes' : 'mañana'; $('span', e).textContent = si ? 'Abierto hasta las 19:30' : hab && m < 540 ? 'Abre hoy a las 9' : `Abre ${a.getDay() === 0 ? 'mañana' : manana} a las 9`; }
estado(); setInterval(estado, 6e4);

/* ---------- nombre de la mascota ---------- */
let nombre = leer('nombre', ''), perro = null; const comoSeLlama = () => nombre.trim() || 'Toto';
function pintarNombre() { $('#preg').textContent = `¿Qué necesita ${comoSeLlama()}?`; $('#listo b').textContent = `${comoSeLlama()} quedó para la foto`; perro?.ponerNombre(comoSeLlama()); }
$('#nombre').value = nombre; $('#t-nombre').value = nombre;
const cambiaNombre = (v, otro) => { nombre = v; otro.value = v; guardar('nombre', v); pintarNombre(); armarTurno(); armarPedido(); };
$('#nombre').addEventListener('input', e => cambiaNombre(e.target.value, $('#t-nombre'))); $('#t-nombre').addEventListener('input', e => cambiaNombre(e.target.value, $('#nombre')));

/* ---------- tienda ---------- */
const VACIAS = new Set('el la los las un una de del para por con que me mi se le lo a y o en es muy algo quiero necesito busco tengo su al no come comer cuando hay porque mas como perro perra gato gata perrito gatito'.split(' '));
const SINON = { destroza: 'rompe', rasguna: 'rascar', arana: 'rascar', arruina: 'rompe', veloz: 'rapido', engulle: 'traga', juguete: 'juguetes', juega: 'jugar', bano: 'bañar', banarlo: 'bañar', ducha: 'bañar', croqueta: 'balanceado', cumpleano: 'cumple', cucha: 'cama', colchon: 'cama', duerme: 'dormir', cachorrito: 'cachorro', oscuridad: 'noche', masca: 'masticar', muerde: 'morder', huele: 'olor', apesta: 'olor', pasear: 'paseo', arnes: 'pechera', pretal: 'pechera', vestido: 'ropa', sillone: 'sillon', mordisco: 'morder', tira: 'tironea', aburre: 'aburrido', aburrida: 'aburrido', ansiosa: 'ansioso' };
const raiz = w => { w = w.replace(/s$/, ''); return sin(SINON[w] || w); };
PRODUCTOS.forEach(p => p.idx = sin([p.n, p.c, p.t, p.d].join(' ')).split(/[^a-z0-9]+/).map(w => w.replace(/s$/, '')));
let F = { cat: '', esp: '', q: '', idea: null }, cuantos = 12;
function buscar() {
  const frase = sin(F.q); let esp = F.esp; if (!esp && /\bgat[oai]/.test(frase)) esp = 'gato'; if (!esp && /\bperr[oai]/.test(frase)) esp = 'perro';
  const ws = frase.split(/[^a-z0-9]+/).filter(w => w.length > 1 && !VACIAS.has(w)).map(raiz);
  let r = PRODUCTOS.filter(p => (!F.cat || p.c === F.cat) && (!esp || p.e.includes(esp)));
  if (ws.length) { r = r.map(p => [p, ws.reduce((s, w) => s + (p.idx.includes(w) ? 3 : w.length > 3 && p.idx.some(x => x.startsWith(w) || (x.length > 4 && w.startsWith(x))) ? 2 : 0), 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
  return { r, buscando: ws.length > 0 };
}
function tarjeta(p, gran) {
  const f = el('button', { className: 'foto' + (p.f ? ' lleno' : ''), type: 'button' }, el('img', { src: img(p), alt: '', loading: 'lazy' })); f.setAttribute('aria-label', 'Ver ' + p.n); f.onclick = () => abrirFicha(p, f);
  const m = el('button', { className: 'mas', type: 'button' }, ico('mas')); m.setAttribute('aria-label', `Agregar ${p.n} al carrito`); m.onclick = () => { agregar(p.id); m.classList.add('ok'); m.replaceChildren(ico('ok')); setTimeout(() => { m.classList.remove('ok'); m.replaceChildren(ico('mas')); }, 1100); };
  const li = el('li', { className: 'pr' + (gran ? ' gran' : '') }, f, el('h3', { textContent: p.n }), el('p', { className: 'precio', textContent: precio(p) }), m); li.dataset.id = p.id; return li;
}
function dibujar() {
  const { r, buscando } = buscar(), ver = r.slice(0, cuantos), G = $('#grilla');
  $('#motivo').textContent = F.idea ? F.idea : buscando ? (r.length ? `${r.length} ${r.length === 1 ? 'opción' : 'opciones'} para ${comoSeLlama()}` : '') : '';
  const gran = ver.length >= 8 ? new Set([0, 9]) : new Set(); G.replaceChildren(...ver.map((p, i) => tarjeta(p, gran.has(i))));
  if (!r.length) { const b = el('button', { className: 'b', textContent: 'Ver todos los productos' }); b.onclick = () => { F = { cat: '', esp: '', q: '', idea: null }; $('#q').value = ''; refrescar(); }; G.append(el('li', { className: 'vacio' }, el('p', { textContent: 'No encontramos nada con esas palabras. Probá con el problema (“tira de la correa”) o con el producto (“pelota”).' }), b)); }
  $('#mas').hidden = r.length <= cuantos;
  $$('#cats .ch').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === F.cat)); $$('#esp .ch').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === F.esp)); $$('#ideas .ch').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === F.idea));
}
function refrescar() { cuantos = 12; const nombrar = () => $$('#grilla .pr').slice(0, 12).forEach(l => l.style.viewTransitionName = 'pr' + l.dataset.id); if (!document.startViewTransition || reducido) return dibujar(); nombrar(); const t = document.startViewTransition(() => { dibujar(); nombrar(); }); t.finished.finally(() => $$('#grilla .pr').forEach(l => l.style.viewTransitionName = '')); }
const chip = (txt, v, f) => { const b = el('button', { className: 'ch', type: 'button', textContent: txt }); b.dataset.v = v; b.onclick = f; return b; };
$('#cats').append(...['', 'Alimentos', 'Snacks', 'Juguetes', 'Paseo', 'Comederos', 'Higiene', 'Cuchas', 'Moda'].map(c => chip(c || 'Todo', c, () => { F.cat = c; refrescar(); })));
$('#esp').append(...[['Perros', 'perro'], ['Gatos', 'gato'], ['Exóticos', 'exotico']].map(([t, v]) => chip(t, v, () => { F.esp = F.esp === v ? '' : v; refrescar(); })));
$('#ideas').append(...IDEAS.map(([t, q, m]) => { const b = chip(t, q, () => { const ya = F.idea === m; F = { cat: '', esp: '', q: ya ? '' : q, idea: ya ? null : m }; $('#q').value = ya ? '' : t; refrescar(); }); b.dataset.m = m; return b; }));
let esp_ = 0; $('#q').addEventListener('input', e => { clearTimeout(esp_); esp_ = setTimeout(() => { F.q = e.target.value; F.idea = null; cuantos = 12; dibujar(); }, 120); });
$('#mas').onclick = () => { const antes = cuantos; cuantos += 12; dibujar(); $$('#grilla .foto')[antes]?.focus({ preventScroll: true }); };

/* ---------- ficha ---------- */
const ficha = $('#ficha'), carro = $('#carro'); let actual = null;
function abrirFicha(p, origen) { actual = p; const f = $('.foto', ficha), im = $('img', f); f.className = 'foto' + (p.f ? ' lleno' : ''); im.src = img(p); im.alt = p.n; $('h2', ficha).textContent = p.n; $('.precio', ficha).textContent = precio(p); $('.d', ficha).textContent = p.d; $('.v', ficha).hidden = !p.v;
  const oi = $('img', origen); if (!document.startViewTransition || reducido) return ficha.showModal(); oi.style.viewTransitionName = 'producto'; const t = document.startViewTransition(() => { oi.style.viewTransitionName = ''; im.style.viewTransitionName = 'producto'; ficha.showModal(); }); t.finished.finally(() => im.style.viewTransitionName = ''); }
$('#f-add').onclick = () => { agregar(actual.id); ficha.close(); carro.showModal(); };
$$('dialog').forEach(d => { $('.cerrar', d).onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); });

/* ---------- carrito ---------- */
let bolsa = leer('bolsa', []).filter(x => porId.has(x[0])), entrega = 'Envío en Rosario';
function agregar(id, n = 1) { const x = bolsa.find(b => b[0] === id); if (x) x[1] += n; else bolsa.push([id, n]); bolsa = bolsa.filter(b => b[1] > 0); guardar('bolsa', bolsa); dibujarBolsa(); }
function dibujarBolsa() { const c = bolsa.reduce((s, b) => s + b[1], 0); $$('.cuenta').forEach(e => { e.textContent = c; e.hidden = !c; }); $('#pie').hidden = !c; $('#pie').style.display = c ? '' : 'none';
  $('#items').replaceChildren(...(c ? bolsa.map(([id, n]) => { const p = porId.get(id), me = el('button', { type: 'button', textContent: '−' }), ma = el('button', { type: 'button', textContent: '+' }); me.setAttribute('aria-label', 'Quitar uno de ' + p.n); ma.setAttribute('aria-label', 'Sumar uno de ' + p.n); me.onclick = () => agregar(id, -1); ma.onclick = () => agregar(id, 1);
    return el('li', {}, el('div', { className: 'foto' + (p.f ? ' lleno' : '') }, el('img', { src: img(p), alt: '' })), el('p', { textContent: p.n }, el('span', { textContent: precio(p) })), el('div', { className: 'cant' }, me, el('output', { textContent: n }), ma)); }) : [el('p', { textContent: `Todavía está vacío. Tocá el + de cualquier producto y aparece acá.` })]));
  if (!c) $('#items p').style.gridColumn = '1/-1'; armarPedido(); }
function armarPedido() { const tot = bolsa.reduce((s, [id, n]) => s + porId.get(id).p * n, 0), desde = bolsa.some(([id]) => porId.get(id).v); $('#total').textContent = (desde ? 'Desde ' : '') + pesos(tot);
  const t = `Hola, Il Cane. Quiero hacer este pedido${nombre.trim() ? ' para ' + nombre.trim() : ''}:\n${bolsa.map(([id, n]) => `${n} x ${porId.get(id).n} (${precio(porId.get(id))})`).join('\n')}\nTotal: ${desde ? 'desde ' : ''}${pesos(tot)}\n${entrega}`; $('#msj2').textContent = t; $('#enviar-pedido').href = 'https://wa.me/?text=' + encodeURIComponent(t); }
$$('[data-carro]').forEach(b => b.onclick = () => carro.showModal());

/* ---------- turnos ---------- */
const opcion = (cont, nom, tipo, lista, marcada, f) => { $(cont).append(...lista.map((o, i) => { const v = o.v ?? o, inp = el('input', { type: tipo, name: nom, value: v, checked: marcada.includes(i) }); inp.addEventListener('change', f); return el('label', {}, inp, o.nodo ?? el('span', { textContent: v })); })); };
const dias = []; { const d = enRosario(); if (d.getHours() >= 16) d.setDate(d.getDate() + 1); while (dias.length < 6) { const fer = (d.getMonth() === 11 && d.getDate() === 25) || (d.getMonth() === 0 && d.getDate() === 1); if (d.getDay() && !fer) { const s = d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', ''); dias.push({ v: d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''), nodo: el('span', {}, el('small', { textContent: s[0].toUpperCase() + s.slice(1) }), el('b', { textContent: d.getDate() })) }); } d.setDate(d.getDate() + 1); } }
const T = $('#turno'); T.addEventListener('submit', e => e.preventDefault());
function armarTurno() { const v = n => $$(`[name=${n}]:checked`, T).map(i => i.value), s = v('serv').map(x => x.toLowerCase()), lista = s.length > 1 ? s.slice(0, -1).join(', ') + ' y ' + s.at(-1) : s[0]; const hora = { Mañana: 'a la mañana (9 a 12)', Mediodía: 'al mediodía (12 a 14)', Tarde: 'a la tarde (14 a 17)' }[v('hora')[0]];
  const t = `Hola, Il Cane. Quiero un turno para ${nombre.trim() || 'mi perro'}, tamaño ${(v('tam')[0] || '').toLowerCase()}.\n${lista ? 'Necesita ' + lista + '.' : 'Quiero que me asesoren sobre qué necesita.'}\nMe queda bien el ${v('dia')[0]}, ${hora}.${$('#traslado').checked ? '\n¿Lo pueden pasar a buscar? Estoy en Zona Sur.' : ''}`;
  $('#msj').textContent = t; $('#enviar-turno').href = 'https://wa.me/?text=' + encodeURIComponent(t); }
opcion('#o-tam', 'tam', 'radio', ['Chico', 'Mediano', 'Grande', 'Gigante'], [0], armarTurno); opcion('#o-serv', 'serv', 'checkbox', ['Baño', 'Corte', 'Limpieza de oídos', 'Corte de uñas'], [0, 1], armarTurno);
opcion('#o-dia', 'dia', 'radio', dias, [0], armarTurno); opcion('#o-hora', 'hora', 'radio', ['Mañana', 'Mediodía', 'Tarde'], [0], armarTurno); $('#traslado').addEventListener('change', armarTurno);
opcion('#o-ent', 'ent', 'radio', ['Envío en Rosario', 'Retiro en el local'], [0], e => { entrega = e.target.value; armarPedido(); });
$$('.flechas [data-r]').forEach(b => b.onclick = () => $('#rollo').scrollBy({ left: b.dataset.r * innerWidth * .6, behavior: reducido ? 'auto' : 'smooth' }));
pintarNombre(); dibujar(); dibujarBolsa(); armarTurno();

/* ---------- sonido sintetizado (apagado hasta que lo piden) ---------- */
const son = { ctx: null, on: false, iniciar() { const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const canal = (tipo, fr, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = tipo; f.frequency.value = fr; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(); return { f, g }; }; this.cep = canal('bandpass', 2600, .8); this.aire = canal('lowpass', 1100, .4); },
  pulso(fr, dur, vol, tipo = 'sine', a = fr) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = tipo; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(a, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(c.destination); o.start(); o.stop(t + dur); }, ult: 0,
  tick(e) { if (!this.on) return; const t = this.ctx.currentTime; this.cep.g.gain.setTargetAtTime(e.util === 'cepillo' && e.sobre ? e.vel * .10 : 0, t, .03); this.cep.f.frequency.setTargetAtTime(1800 + e.vel * 2200, t, .05); this.aire.g.gain.setTargetAtTime(e.util === 'secador' && e.sobre ? .16 : 0, t, .08);
    if (e.sobre && e.vel > .04 && t - this.ult > .11) { if (e.util === 'tijera') { this.ult = t + .06; this.pulso(5200, .035, .05, 'square', 2600); } if (e.util === 'espuma') { this.ult = t; const f = 500 + Math.random() * 900; this.pulso(f, .07, .05, 'sine', f * 1.9); } } } };
$('#sonido').onclick = e => { if (!son.ctx) son.iniciar(); son.on = !son.on; son.on ? son.ctx.resume() : son.ctx.suspend(); e.target.textContent = son.on ? 'Silenciar' : 'Activar sonido'; };

/* ---------- perro 3D ---------- */
const portada = $('#portada'), lienzo = $('#perro'), cursor = $('.cursor');
const sinPerro = () => { portada.classList.remove('vivo'); portada.classList.add('fija'); cursor.classList.remove('si'); };
async function traerPerro() {
  let mod; try { mod = await import('./perro.js'); await document.fonts.ready; await document.fonts.load('800 100px "Unbounded Variable"');
    perro = mod.crearPerro({ canvas: lienzo, reducido, alPeinar: v => { $('#pct').textContent = `Peinado ${Math.round(v * 100)}%`; $('.avance').style.setProperty('--v', v); $('#listo').classList.toggle('si', v >= 1); }, alRendirse: () => { sinPerro(); perro = null; } });
  } catch (err) { console.warn('Sin 3D, queda la imagen fija', err); sinPerro(); return; }
  window.__perro = perro; pintarNombre(); perro.paso(.016); perro.pintar(); portada.classList.add('vivo'); if (!window.__quieto) perro.iniciar();
  $('.colores').append(...Object.entries(mod.PELAJES).map(([k, c]) => { const b = el('button', { type: 'button' }, el('i')); b.style.setProperty('--c', c.punta); b.setAttribute('aria-label', 'Pelo ' + k); b.setAttribute('aria-pressed', k === 'canela'); b.onclick = () => { perro?.pelaje(k); $$('.colores button').forEach(x => x.setAttribute('aria-pressed', x === b)); }; return b; }));
  new ResizeObserver(() => { perro?.medir(); if (window.__quieto) perro.pintar(); }).observe(portada); new IntersectionObserver(([e]) => { perro?.ver(e.isIntersecting); if (!e.isIntersecting) { perro?.fuera(); cursor.classList.remove('si'); } }).observe(portada);
  const mover = (x, y) => { if (!perro) return; cursor.style.transform = `translate(${x}px,${y}px)`; perro.puntero(x, y); };
  let manual = false, tactil = false; setInterval(() => { if (!perro) return; const e = perro.estado(); cursor.classList.toggle('si', e.sobre); lienzo.style.cursor = e.sobre ? 'none' : ''; son.tick(e); }, 60);
  portada.addEventListener('pointermove', e => { manual = true; if (!perro) return; if (e.pointerType === 'touch') return; if (e.target.closest('.mesa,.dicho>*,.listo,.avance')) return perro?.fuera(); mover(e.clientX, e.clientY); });
  portada.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') perro?.fuera(); });
  lienzo.addEventListener('pointerdown', e => { manual = true; if (e.pointerType !== 'touch') { perro?.apretar(true); } }); addEventListener('pointerup', () => perro?.apretar(false));
  // en el teléfono: si el dedo cae sobre el perro, peina; si cae afuera, la página sigue bajando
  lienzo.addEventListener('touchstart', e => { manual = true; const t = e.touches[0]; tactil = e.touches.length === 1 && perro?.toca(t.clientX, t.clientY); if (tactil) { e.preventDefault(); mover(t.clientX, t.clientY); perro?.apretar(true); } }, { passive: false });
  lienzo.addEventListener('touchmove', e => { if (tactil) { e.preventDefault(); mover(e.touches[0].clientX, e.touches[0].clientY); } }, { passive: false });
  ['touchend', 'touchcancel'].forEach(n => lienzo.addEventListener(n, () => { tactil = false; perro?.apretar(false); perro?.fuera(); }));
  $$('.h').forEach(b => b.onclick = () => { perro?.herramienta(b.dataset.u); $$('.h').forEach(x => x.setAttribute('aria-pressed', x === b)); $('use', cursor).setAttribute('href', '#i-' + b.dataset.u); });
  // una sola pasada de muestra, para que se entienda que se puede tocar
  if (!reducido && !window.__quieto) setTimeout(() => { if (manual || scrollY > 200) return; const b = portada.getBoundingClientRect(), an = innerWidth > 900, cx = b.left + b.width * (an ? .715 : .5), cy = b.top + (an ? b.height * .22 : 130), an0 = (an ? b.height * .19 : 80), t0 = performance.now(); perro?.apretar(true); const ir = t => { if (manual) return; const k = (t - t0) / 1700; if (k > 1) { perro?.apretar(false); return perro?.fuera(); } const s = .5 - .5 * Math.cos(k * Math.PI); mover(cx - an0 + s * an0 * 2, cy - Math.sin(s * Math.PI) * an0 * .35 + 20); requestAnimationFrame(ir); }; requestAnimationFrame(ir); }, 900);
}
$('[data-ir]').onclick = () => $('#peluqueria').scrollIntoView(); $('[data-denuevo]').onclick = () => perro?.deNuevo();
(window.requestIdleCallback || (f => setTimeout(f, 60)))(traerPerro, { timeout: 600 });
