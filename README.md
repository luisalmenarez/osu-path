# osu!path

Una web de código abierto que lee el perfil público de un jugador de osu! (standard) y le recomienda
mapas: para su estilo (por ejemplo, DT o nomod), para pulir la habilidad que le falta y para "robar
pp" del top de jugadores cercanos en su país.

Está en la Fase 0: el cliente de la API de osu! ya funciona; las pantallas llegan en los próximos
PRs. La visión y el alcance están en el [PDD](docs/PDD.md), el estado en
[`docs/ESTADO.md`](docs/ESTADO.md) y las decisiones en [`docs/decisions.md`](docs/decisions.md).
El proyecto nace de una plantilla personal de Next.js 16 (Bun, Prisma, Better Auth, Tailwind,
Vitest y Playwright).

## Correrlo en local

Requisitos: [Bun](https://bun.sh) 1.4.4, Node 24 y Docker.

```sh
bun install
cp .env.example .env     # completa BETTER_AUTH_SECRET (openssl rand -base64 32) y las de osu!
bun run db:up            # Postgres 17 en Docker, en el puerto 5434
bun run db:migrate
bun run osu:check <usuario>   # comprueba las credenciales de osu!
bun run dev              # http://localhost:3000
```

`bun run lint`, `typecheck`, `format:check`, `test` y `test:e2e` son lo mismo que corre el CI.

## Registrar una aplicación OAuth en osu!

1. Entra a <https://osu.ppy.sh> con tu cuenta y abre **Settings → OAuth → New OAuth Application**.
2. Ponle un nombre (por ejemplo, `osu!path local`). La _Application Callback URL_ no se usa, porque
   osu!path solo lee datos públicos con _client credentials_: sirve `http://localhost:3000`.
3. Copia el **Client ID** en `OSU_CLIENT_ID` y el **Client Secret** en `OSU_CLIENT_SECRET`, en tu
   `.env`. El secreto nunca va al repositorio.
4. Prueba con `bun run osu:check <tu usuario>`. La API pide no pasar de 60 peticiones por minuto.
