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

## Sigue

- **PR 3 · feat: listas de mapas.** "Para tu estilo" y "Robar pp".
- Después, PR 4 (descarga y "Para pulir", con E2E).
