# Estado (se actualiza en el PR que cierra cada tarea)

## Fase 0 · Listo (PR 1: arranque y cliente de la API de osu!)

- Repo desde la plantilla, con el nombre osu!path y Postgres local en el puerto 5434.
- `OSU_CLIENT_ID` y `OSU_CLIENT_SECRET`, obligatorias y validadas en `src/lib/env.ts`.
- Cliente de la API de osu! v2 en `src/features/osu-api`: token en memoria, usuario, top 100, mapas
  más jugados, ranking por país y atributos con mods; reintenta ante un 429.
- `bun run osu:check <usuario>` y el ADR osu!path 001 (alcance y flujos críticos de la Fase 0).

## Sigue

- **PR 2 · feat: perfil del jugador.** `/u/[usuario]` con la tarjeta y el estilo desde el top 100.
- Después: PR 3 (listas "Para tu estilo" y "Robar pp") y PR 4 (descarga y "Para pulir", con E2E).
