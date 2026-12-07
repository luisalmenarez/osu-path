# Estado (se actualiza en el PR que cierra cada tarea)

## Fase 0 · Listo

- **PR 1 · arranque y cliente de la API de osu!** Repo desde la plantilla, Postgres local en el
  puerto 5434, `OSU_CLIENT_ID` y `OSU_CLIENT_SECRET` validadas, `bun run osu:check <usuario>` y el
  ADR osu!path 001 (alcance y flujos críticos de la Fase 0).
- **PR 2a · cálculo del perfil.** Cliente de osu! en `src/lib/osu-api`; reglas del perfil en
  `src/features/profile` (estilo, rangos, aim/speed y techo, con el peso del pp); loader con
  atributos cacheados un día; modo `OSU_API_MOCK` con el snapshot de AlmeisZ. ADR osu!path 002.

## Sigue

- **PR 2b · feat: página del perfil.** `/` con el buscador y `/u/[usuario]` con la tarjeta, el
  estilo, los rangos, la barra aim/speed, las 5 mejores plays y sus estados; E2E del flujo (a).
- Después: PR 3 (listas "Para tu estilo" y "Robar pp") y PR 4 (descarga y "Para pulir", con E2E).
