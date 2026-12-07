# osu!path

Una web de código abierto que lee el perfil público de un jugador de osu! (standard) y le recomienda
mapas: para su estilo (por ejemplo, DT o nomod), para pulir la habilidad que le falta y para "robar
pp" del top de jugadores cercanos en su país.

Está en la Fase 0: en `/u/<usuario>` muestra el perfil del jugador, su siguiente paso y tres listas
de mapas ("Para tu estilo", "Para pulir" y "Robar pp"), y cada lista se descarga con un comando. La
visión y el alcance están en el [PDD](docs/PDD.md), el estado en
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

## Descargar los mapas de una lista

Cada lista de la web tiene un botón **Copiar comando**. Ese comando, o una lista de sets a mano,
baja los mapas como `.osz` para arrastrarlos a la ventana de osu!lazer:

```sh
bun run maps:download --user <usuario> --list estilo   # o pulir, o robar
bun run maps:download 1234567 2345678                  # sets sueltos, por su ID
bun run maps:download --user <usuario> --list pulir --out ~/osu   # otra carpeta
```

- La lista se calcula con las mismas reglas de la web, así que pide `OSU_CLIENT_ID` y
  `OSU_CLIENT_SECRET` en `.env`. Antes de bajar, imprime la dificultad y los mods de cada mapa,
  porque un `.osz` trae todas las dificultades del set.
- La carpeta por defecto es `~/Downloads/osu-mapas`. El registro `.descargados.txt` de esa carpeta
  guarda lo que ya bajó, porque osu!lazer borra los `.osz` al importarlos; correr el mismo comando
  otra vez sigue desde donde quedó.
- **Los `.osz` vienen de mirrors de terceros** (catboy.best, nerinyan, osu.direct y beatconnect),
  no de osu!: la descarga oficial pide iniciar sesión en osu!, y osu!path no maneja la sesión de
  nadie. Los mirrors limitan las descargas por IP; el comando espera 1,5 s entre descargas, reintenta
  una vez tras 60 s si lo frenan y, si siguen bloqueando, se detiene y pide volver en unas horas. Lo
  que no se pudo bajar queda listado con su link a osu.ppy.sh, para bajarlo a mano con tu sesión.
