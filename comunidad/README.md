# SIMWORLD Comunidad · prototipo 0.3.0
Aplicación web jugable independiente: recorre Mar del Plata con tu avatar sobre su red vial real, y prueba decisiones comerciales ficticias durante ocho semanas. No necesita cuenta ni conexión a un backend.
- Mapa real de Mar del Plata: 6.018 tramos, 28.419 nodos, 39.054 segmentos conectados y 109 lugares nominales del extracto OpenStreetMap del 21/12/2026. Activá la exploración y usá ⌂ para alternar vista ciudad/seguimiento; A identifica calle y zona. Selección de partida disponible tras cargar el mapa. Movimiento arcade, no navegación. Dataset separado bajo ODbL; [fuente y licencia](map-source/LICENSE.md).
- Mapa procedural de entrenamiento con perspectiva 2.5D y vista superior 2D, marcadores, filtro, búsqueda, giro, arrastre y zoom.
- Abrir comercio, invertir, comprar inventario, fijar precios, promocionar, avanzar semanas y consultar resultados.
- Turno interactivo sobre el mismo mapa costero: recogé lotes de tu inventario en el Centro comunitario, entregá en los lugares existentes antes del reloj y aplicá las ventas a tu misma semana. Modo single-player; cruceta táctil o flechas/WASD, A/Z recoge y entrega, B/X vuelve, pausa; alterná 2D pixel y perspectiva 2.5D; cancelá sin cambiar saldo. La simulación automática anterior sigue disponible.
- Escena estática y jugador separados: mover al personaje redibuja solo la capa de ruta y jugador. El mapa actual es Canvas procedural, no mallas WebGL. No se cambian las coordenadas, lugares, guardado ni música existente.
- Avatar original personalizable: 192 combinaciones de pelo, piel, ropa y estilo, sprite direccional animado y guardado local. Exploración libre desde Explorar, sin tener negocio: visitá los siete lugares originales y presioná A para conocerlos. No modifica tu economía.
- Consola portátil original con botones grandes A/B y cruceta, modo 2D pixel de entrada, alternancia de vista sin cambiar de partida.
- Ofertas de práctica predefinidas, guardadas exclusivamente en el navegador.
- Manifest PWA y caché offline de recursos estáticos; instalación depende del navegador.
No hay multijugador, GPS, dinero, APIs privadas, servidores propios ni identidad de usuarios. Las operaciones económicas son ficticias; la cartografía OSM es geográfica real y tiene su propia licencia. El mapa se carga sólo al entrar en el modo ciudad; el juego económico sigue usando el distrito de entrenamiento.
Ejecutar localmente: en app/, python -m http.server 8000 --bind 127.0.0.1. Pruebas: node --test tests/engine.test.mjs tests/turn.test.mjs tests/avatar.test.mjs tests/mdp.test.mjs.

Música original instrumental Costa de feria, sintetizada sin muestras ni melodías ajenas; código de composición en audio-source/compose.py. Control de reproducción y volumen, nunca autoplay.
