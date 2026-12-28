# Mapa de Mar del Plata · fuente y licencia de datos
**© OpenStreetMap contributors.** Datos cartográficos bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) y [atribución oficial](https://www.openstreetmap.org/copyright).
La base derivada completa se distribuye en ../app/mdp-roads.json bajo la misma ODbL 1.0.
Snapshot OSM 2026-12-21T09:21:50Z. Rectángulo WGS84 [-38.14,-57.70,-37.88,-57.49] (sur,oeste,norte,este).
Consulta Overpass incluida. Descargá el JSON de Overpass (consulta única, sujeto a disponibilidad y reglas del servidor), y ejecutá:
`python build_map.py mdp-osm.json ../app/mdp-roads.json`
Se excluyen datos de usuarios/editores, metadatos personales y atributos ajenos a la red vial; sólo se conservan geometría, topología, clases y nombres de vías y lugares. Proyección local aproximada, metros enteros; vías recortadas a rectángulo por nodos. No es un producto de navegación ni certifica exhaustividad de cada vía/edificio.
El código y arte del juego son independientes de esta base cartográfica.

## Capa adicional de edificios y áreas verdes
`mdp-sites.json` es una base derivada independiente ODbL-1.0, snapshot 2026-12-27T21:25:36Z, mismo rectángulo WGS84. Consulta limitada `mdp-sites.overpass` de espacios públicos seleccionados y contornos etiquetados de edificios; no es inventario completo ni incluye alturas. Descarga única a través de https://overpass.private.coffee/api/interpreter. Los nombres residenciales se excluyen y no se retienen direcciones, usuarios, editores u otros datos identificatorios. Reproducir con `python build_sites.py raw.json ../app/mdp-roads.json ../app/mdp-sites.json`.
