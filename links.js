import { PRODUCTOS, DESTACADOS } from './productos.js';
import { mostrarEstado } from './horario.js';
mostrarEstado(document.querySelector('#abierto'));
const pesos = n => '$\u00a0' + n.toLocaleString('es-AR'), el = (t, o = {}, ...h) => { const e = Object.assign(document.createElement(t), o); e.append(...h); return e; };
const lista = DESTACADOS.map(id => PRODUCTOS.find(p => p.id === id)).filter(Boolean);
document.querySelector('#vistos').append(...lista.map(p => el('li', {}, el('a', { href: `index.html?producto=${p.id}#tienda` },
  el('span', { className: 'foto' + (p.f ? ' lleno' : '') }, el('img', { src: `img/p${p.id}.webp`, alt: '' })), el('b', { textContent: p.n }), el('span', { className: 'precio', textContent: (p.v ? 'Desde ' : '') + pesos(p.p) })))));
document.querySelector('.vistos').hidden = !lista.length;
