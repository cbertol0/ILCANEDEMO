# Il Cane, demo de rediseño

Propuesta de rediseño para Il Cane, peluquería canina y pet shop de Rosario. No es el sitio oficial.

- `index.html`, `estilo.css`, `app.js`: la página
- `productos.js`: los 48 productos de la demo (precios de ilcanepetshop.com al 22/12/2026)
- `perro.js`, `perro-malla.js`: el perro 3D
- `libs/`: Three.js 0.180.0 (licencia MIT)

No necesita compilación. Para verla en la computadora, abrí una terminal en esta carpeta, corré `python -m http.server` y entrá a `http://localhost:8000`. Con doble clic en `index.html` no funciona, porque usa módulos de JavaScript.

Los botones de WhatsApp de pedidos y turnos no tienen número cargado a propósito: en la demo se elige a quién mandar el mensaje. Se cambia en `app.js`, buscando `https://wa.me/?text=`.
