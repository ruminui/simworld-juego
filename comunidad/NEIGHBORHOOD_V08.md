# Radar de necesidades · SIMWORLD Comunidad

Una ronda semanal de situaciones inventadas para practicar decisiones de comercio y cooperación. Dos oportunidades por semana; una única elección, con dos alternativas por oportunidad. Los siete barrios son referencias geográficas del mapa existente, no estadísticas, límites territoriales ni actividades reales.

- **Pedido de reparto:** entregar unidades a la red ficticia completa o compartir una carga menor.
- **Excedente:** comprar inventario a precio simulado o intercambiar unidades por confianza.
- **Feria de cercanía:** evaluar costo inicial del puesto frente a ingreso, inventario y reputación.
- **Faltante de insumos:** reponer con unidades o aportar capital al acopio.

El panel muestra costo inicial, ingreso, cantidad de inventario y reputación. La decisión usa exactamente el mismo capital, inventario y reputación del negocio. Sin fondos o stock suficientes no se aplica; vencimiento al avanzar la semana y máximo una decisión barrial por semana. La cooperación preexistente sigue independiente como acción propia, pero comparte los mismos recursos. No hay dinero adicional, pagos reales, cuentas ni interacción entre jugadores. El turno de entregas bloquea decisiones hasta aplicarlo o cancelarlo.

La semilla fija permite reproducir las oportunidades durante la temporada de ocho semanas; el historial se guarda localmente junto al negocio y recupera recibos de práctica. El saldo incluye los eventos; el resultado semanal del negocio conserva costo estándar de referencia de $12 por unidad y no es un balance contable ni desglosa los eventos. Los valores son exclusivamente de juego.

Pruebas locales: `cd comunidad && node --test tests/neighborhood*.test.mjs`. Para comprobar toda la aplicación: `node --test tests/*.test.mjs` (las pruebas visuales existentes usan @napi-rs/canvas).
