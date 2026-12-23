# SIMWORLD Comunidad · prototipo 0.1
Aplicación web jugable independiente, creada desde cero para explorar una ciudad costera imaginaria y probar decisiones de un comercio durante ocho semanas. No necesita cuenta ni conexión a un backend.
- Mapa procedural con perspectiva 2.5D y vista superior 2D, marcadores, filtro, búsqueda, giro, arrastre y zoom.
- Abrir comercio, invertir, comprar inventario, fijar precios, promocionar, avanzar semanas y consultar resultados.
- Ofertas de práctica predefinidas, guardadas exclusivamente en el navegador.
- Manifest PWA y caché offline de recursos estáticos; instalación depende del navegador.
No hay multijugador, geolocalización real, dinero, APIs, servidores privados ni identidad de usuarios. Todos los datos son ficticios.
Ejecutar localmente: en app/, python -m http.server 8000 --bind 127.0.0.1. Pruebas: node --test tests/engine.test.mjs.

Música original instrumental Costa de feria, sintetizada sin muestras ni melodías ajenas; código de composición en audio-source/compose.py. Control de reproducción y volumen, nunca autoplay.
