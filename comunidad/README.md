# SIMWORLD Comunidad · prototipo 0.2.1
Aplicación web jugable independiente, creada desde cero para explorar una ciudad costera imaginaria y probar decisiones de un comercio durante ocho semanas. No necesita cuenta ni conexión a un backend.
- Mapa procedural con perspectiva 2.5D y vista superior 2D, marcadores, filtro, búsqueda, giro, arrastre y zoom.
- Abrir comercio, invertir, comprar inventario, fijar precios, promocionar, avanzar semanas y consultar resultados.
- Turno interactivo sobre el mismo mapa costero: recogé lotes de tu inventario en el Centro comunitario, entregá en los lugares existentes antes del reloj y aplicá las ventas a tu misma semana. Modo single-player; alterná 2D pixel y perspectiva 2.5D; cancelá sin cambiar saldo. La simulación automática anterior sigue disponible.
- Escena estática y jugador separados: mover al personaje redibuja solo la capa de ruta y jugador. El mapa actual es Canvas procedural, no mallas WebGL. No se cambian las coordenadas, lugares, guardado ni música existente.
- Ofertas de práctica predefinidas, guardadas exclusivamente en el navegador.
- Manifest PWA y caché offline de recursos estáticos; instalación depende del navegador.
No hay multijugador, geolocalización real, dinero, APIs, servidores privados ni identidad de usuarios. Todos los datos son ficticios.
Ejecutar localmente: en app/, python -m http.server 8000 --bind 127.0.0.1. Pruebas: node --test tests/engine.test.mjs tests/turn.test.mjs; la prueba de rasterización QA requiere Canvas nativo.

Música original instrumental Costa de feria, sintetizada sin muestras ni melodías ajenas; código de composición en audio-source/compose.py. Control de reproducción y volumen, nunca autoplay.
