<div align="center">

<img src="assets/simworld-banner.svg" alt="SIMWORLD · Un mundo para crear y crecer" width="100%">

# SIMWORLD

**Simulación empresarial · Mundos virtuales · Desarrollo colaborativo**

EN DESARROLLO · PROTOTIPO JUGABLE · 2D/3D


</div>

## La propuesta

**SIMWORLD** es un videojuego de simulación empresarial en el que explorás un mundo virtual, personalizás tu personaje y tomás decisiones para desarrollar negocios. Combina gestión económica, interacción con un entorno simulado y experiencias visuales 2D y 3D.

Estamos construyendo el proyecto de manera colaborativa. Esta versión permite probar mecánicas y proponer mejoras sobre una base de juego existente.

## Qué podés probar

| Módulo | Experiencia actual |
| :--- | :--- |
| **Ciudad 2D** | Explorar oportunidades ficticias, consultar publicaciones, marcar favoritos y simular interacciones. |
| **Distrito 3D** | Visualizar una tienda virtual y alternar entre las vistas 2D y 3D. |
| **Simulación comercial** | Elegir mercado, café o tecnología y tomar decisiones durante una temporada de 12 semanas. |
| **Avatar** | Personalizar el personaje, sus opciones visuales y su perfil de demostración. |
| **Progreso de partida** | Guardar voluntariamente una partida local y exportar un reporte de la temporada. |

## Feria Relámpago (candidato independiente)

Microjuego de entregas de cinco turnos, una misma partida con vista pixel 2D o escena 3D (WebGL y render por CPU si WebGL no está disponible). Visitá `/retro.html`. Motor de reglas en `retro-core.js`; renderizadores separados; economía ficticia sin alterar la simulación comercial. Pruebas: `node --test test-retro.cjs`.

## Estado del proyecto

> **Prototipo jugable en desarrollo.** La edición de este repositorio es autónoma, con datos ficticios. Todavía no incluye cuentas reales, economía real, pagos, servidores multijugador ni persistencia compartida.

## Cómo probarlo

1. Cloná el repositorio.
2. Desde la carpeta del juego, iniciá un servidor HTTP local.

```bash
git clone https://github.com/ruminui/simworld-juego.git
cd simworld-juego
python -m http.server 8000 --bind 127.0.0.1
```

3. Abrí [http://127.0.0.1:8000](http://127.0.0.1:8000) en el navegador.

No hace falta registrar una cuenta ni configurar una clave API.

## Equipo de colaboración

**Luciano · Eloy · Jan · Jorge · Leandro · Marce · Matías · Nicolás**

Somos un grupo de personas interesadas en desarrollar el proyecto. Las áreas y los aportes concretos se definirán entre todos, según la experiencia, el interés y la disponibilidad de cada integrante.

## Próximos frentes

| Área | Qué podemos explorar y mejorar |
| :--- | :--- |
| Diseño de juego | Progresión, objetivos, economía, narrativa y equilibrio. |
| Programación | Controles, escenarios, interacción, rendimiento y compatibilidad. |
| Arte y audiovisual | Personajes, ambientes, animación, sonido y música. |
| UX y accesibilidad | Interfaz móvil, navegación y claridad de la experiencia. |
| Pruebas | Reproducir fallos, registrar mejoras y validar cambios. |
| Producción | Evaluar alcance, derechos y condiciones de convocatorias de videojuegos. |

## Cómo colaborar

- Proponé ideas y reportá errores mediante **Issues**.
- Trabajá en una rama separada para cada cambio.
- Abrí un **Pull Request** y explicá qué mejora, cómo probarlo y qué falta.
- Revisemos los aportes antes de integrarlos.
- Usá datos ficticios y recursos propios o autorizados. No incluyas claves, contraseñas, información personal ni bases de datos reales.

## Tecnologías

HTML · CSS · JavaScript · WebGL / Three.js

El proyecto está organizado para que cada persona pueda explorar, probar y proponer mejoras. La licencia de Three.js se conserva en [vendor/LICENSE.three.txt](vendor/LICENSE.three.txt).

---

<div align="center"><strong>SIMWORLD</strong> · Construyamos juntos el próximo mundo.</div>
