# SIMWORLD Comunidad — evolución funcional
**V0.6 RC1 · 28/12/2026.** Documento de diseño, las funciones descritas como pendientes no se implementaron. El resultado es un simulador comunitario original con el objetivo de que personas y emprendimientos compartan conocimientos, intercambien recursos y aprendan a cooperar; sin política, campañas, ni representación de autoridades reales.

## Aprendizaje de UX (fuente pública)
La [presentación pública de MuniSim](https://www.munisim.com.ar/) describe decisiones con calendario, presupuesto, necesidades y dificultades diferenciadas sobre cartografía real, partidas locales y salas. Son patrones generales de simulación, no se usa ni se adapta su código, imágenes, textos, cifras, datos o interfaz. La interpretación propia sustituye gobierno por cooperación voluntaria entre personas y actividades ficticias, y mantiene la cartografía propia ya existente con [atribución OSM](map-source/LICENSE.md).

## RC1 entregado
Una sola economía en la partida original (capital, inventario, reputación, ocho semanas), sin moneda o cuenta nueva. Cada acción registra semana, tipo y reputación realmente obtenida. Costos y efectos visibles antes; máximo una decisión por semana, sin saldo ni existencias negativos; objetivo de diversidad + reserva. No altera la simulación industrial ni la exploración/entregas sobre mapa real. La etiqueta "resultado comercial semanal" no incluye intercambios, visibles en su registro aparte.

## Siguiente versión: necesidades, eventos y presupuesto
| Módulo | Contrato propuesto | Aceptación requerida |
|---|---|---|
| Necesidades de vecinos/clientes | `need:{id,week,districtId,category,units,deadline,status}` generado por PRNG local, sin personas ni direcciones | Demanda reproducible por semilla; cada necesidad se resuelve o vence una sola vez |
| Eventos de actividad | `event:{id,week,kind,deltaDemand,expiresAt}` con límites por escenario; cambios siempre previos a confirmación | Misma semilla y acciones => resultado idéntico; no saldo negativo, fin de semana atómico |
| Presupuesto | `ledger:{eventId,week,kind,deltaCash,deltaStock,deltaRep}` exclusivamente sobre saldo original | Reconciliación apertura + entradas − egresos = cierre; prohibir ID duplicado, exportación local explícita |
| Equipos y empleo ficticios | `team:{role,capacity,costPerWeek}` por función sin identidad personal | Capacidad máxima y gastos exactos; no contrataciones reales, no penalizar grupos reales |
| Compromisos/contratos | `commitment:{id,needId,qty,dueWeek,status}`; estados offered/accepted/completed/expired/cancelled | Aceptar, cumplir, vencer y cancelar transiciones válidas; sin doble entrega o recompensa |
| Objetivos por periodos | metas semanales y de ciclo (8 semanas actual; trimestre sólo tras protocolo de versión nuevo) | Objetivos deterministas, métricas económicas y de colaboración separadas |
| Niveles por distrito | conservar dataset real OSM; dificultad mediante parámetros ficticios documentados; rutas sobre grafo vial existente | Nada de direcciones o entidades inventadas como reales; test de conectividad y presupuesto de rendimiento |
| Diario | eventos locales ordenados y recibo exportable de acción; versión/schema y límites | Importación de prueba con versión válida, rechazo de campos desconocidos, restitución sin alterar original |
| Cooperación en salas | primero intercambio local de paquetes de propuesta anónimos, no "online"; después sólo si existe infraestructura autorizada y consentimiento | Offline debe decir "local"; conexión real, permisos, cuotas, moderación, conflictos e idempotencia antes de habilitar multiusuario |
| Persistencia local | preservación del guardado actual, migración reversible, validación estricta y recuperación de corruptos | localStorage sin datos personales; versión antigua sin cambios; historial inválido fail-closed; no tracking ni sincronización silenciosa |

## Secuencia
1. Auditoría económica y pruebas de eventos reproducibles. Integrar en una rama única del juego existente bajo revisión.
2. Aprovechar misiones de rutas reales: eventos de entrega ficticios conectados al negocio con confirmación única; conservar cancelación y exploración libre.
3. Validar mobile (360 × 640, 390 × 844), escritorio, teclado, zoom, PWA/offline; medir FPS y memoria, triángulos equivalentes de Canvas, tráfico y consumo por sesión sin inventar métricas.
4. Sólo si se autoriza una futura infraestructura compartida: prototipo con usuarios sintéticos, aislamiento y controles explícitos. El actual no requiere cuenta y es single-player.

## Frontera de contribución
Todo nuevo aporte para esta edición se revisa como pequeño parche propio, con licencia verificable, pruebas y datos públicos o ficticios. No añadir información interna de otros proyectos, imágenes de terceros, credenciales, datos de personas o supuestas alianzas. No publicar hasta aprobación de mantenedores.

## Avance RC 0.7: barrio como ámbito económico
Implementados siete perfiles de Mar del Plata asociados a puntos nominales del mapa OSM existente, selector en interfaz Feria y selección de centros dorados desde la vista completa de la ciudad. Una única acción semanal guarda barrio y reputación efectivamente obtenida; sus efectos de recursos son verificables por perfil. Los valores son parámetros ficticios; no representan estadísticas ni entidades reales. Los centros son referencias, no delineamientos administrativos. Para futuras ciudades se reserva catálogo por identificador y se requiere una migración versionada de transacciones a `{cityId,districtId,profileVersion,actionId}` antes de ampliar o cambiar tasas históricas. No modificar perfiles retrospectivamente.
