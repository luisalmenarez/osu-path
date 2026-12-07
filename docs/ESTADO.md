# Estado (se actualiza en el PR que cierra cada tarea)

## Fase 0 · Listo

- **PR 1 · arranque y cliente de la API de osu!** Repo desde la plantilla, Postgres local en el
  puerto 5434, `OSU_CLIENT_ID` y `OSU_CLIENT_SECRET` validadas, `bun run osu:check <usuario>` y el
  ADR osu!path 001 (alcance y flujos críticos de la Fase 0).
- **PR 2 · perfil del jugador.** `/` con el buscador y `/u/[usuario]` públicos: tarjeta del
  jugador, estilo (con el peso del pp), rangos cómodos, barra aim/speed, 5 mejores plays, estados (no
  existe, menos de 10 scores, osu! no responde) y esqueleto de carga. Cliente de osu! en
  `src/lib/osu-api`, atributos cacheados un día y modo `OSU_API_MOCK` con el snapshot de AlmeisZ.
  E2E del flujo crítico (a). ADR osu!path 002 a 004 (004: un PR por funcionalidad, ~800 líneas).

- **PR 3 · listas de mapas.** "Para tu estilo" y "Robar pp" en `/u/[usuario]`, desde los tops de
  los 40 jugadores justo encima en el ranking del país, sin los sets ya jugados. Hasta 20 mapas por
  lista, con portada, dificultad, mods, estrellas con mods, BPM, duración, pp de referencia,
  número de tops, motivo y link al set. Cargan después del perfil (Suspense). Caché de la API por
  argumentos con `unstable_cache`. E2E del flujo crítico (b). ADR osu!path 005 y 006.

- **PR 4 · "Para pulir", siguiente paso y descarga.** El siguiente paso del jugador (speed, aim o
  stamina) y la lista "Para pulir" debajo de él. "Robar pp" ponderada por el estilo, una dificultad
  por set en las tres listas y 50 llamadas de atributos como máximo para las listas.
  `bun run maps:download` (sets sueltos o `--user … --list estilo|pulir|robar`) y botón "Copiar
  comando" en cada lista. E2E del flujo crítico (c). ADR osu!path 007. **Con esto cierra la Fase 0.**

## Sigue

- **PR 5 · diseño final** de las pantallas.

## Pendiente antes de abrir el repo

- Bajar las llamadas a la API en frío: hoy un perfil con sus listas hace unas 144 la primera vez,
  más de las 60 por minuto que pide osu!.
- Actualizar Next.js (16.4.3) por la vulnerabilidad conocida que avisa al arrancar.
