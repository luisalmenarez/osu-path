# osu!path

**[osu-path.vercel.app](https://osu-path.vercel.app)** · [English](#in-english) · [Español](#en-español)

![El perfil de un jugador en osu!path](docs/images/jugador.jpg)

## In English

osu!path reads the public profile of an osu! (standard) player and tells them what to play next:

- **For your style:** new maps in their comfort range of stars with mods, BPM and length.
- **To polish:** maps a bit below their zone that ask for more of the skill they lack.
- **Steal pp:** maps worth more than their #50 play, from the tops of the players right above them
  in their country ranking.

Every map, or a whole list, downloads as an `.osz` with one click, straight from community mirrors
to the player's browser. It also shows their profile, the next skill to work on and a shareable player card, puts two
players side by side (their skills, ranges and the maps from the other's top they haven't played),
and shows where they stand against the players right above them in their country, with a goal
rank and a simulator of how much a new play would add to their total pp. Its catalog (`/mapas`)
holds every map it has measured, with filters and a page per map. "This is me" on a player's card
keeps them in the header, one tap from their pages, with no account. The site
speaks Spanish and English. It uses the public osu! API and is not affiliated with osu! or ppy.
To run it locally you only need osu! OAuth credentials: see
[Correrlo en local](#correrlo-en-local). The code and its comments are in English; the docs, in Spanish.
Visits are counted with Vercel Web Analytics: pages viewed, country, browser and referrer, with
no tracking cookies.

## En español

osu!path es una web de código abierto que lee el perfil público de un jugador de osu! (standard) y
le dice qué jugar después. Escribe tu usuario (o pega el link de tu perfil) y recibes:

- **Tu perfil:** estilo (DT o nomod), rangos cómodos de estrellas con mods, BPM y duración, radar
  de habilidades y tu techo.
- **Tu siguiente paso:** si te toca subir el aim, el speed o aguantar mapas más largos.
- **Tres listas de mapas que no has jugado**, con la dificultad y los mods exactos:
  - **Para tu estilo:** dentro de tu zona cómoda.
  - **Para pulir:** un poco por debajo de tu zona, pero con más de la habilidad que te falta.
  - **Robar pp:** dan más que tu play #50, y salen del top de los jugadores justo encima de ti en
    el ranking de tu país.
- **Descarga con un clic:** cada mapa, o la lista entera, baja como `.osz` desde tu navegador.
- **Tu carta de jugador**, para descargar o compartir.
- **Comparar a dos jugadores** (`/comparar/a/b`): las dos cartas enfrentadas, el radar de los
  dos, en qué eje gana cada uno y los mapas del top del segundo que el primero no ha jugado.
- **Jugadores cercanos y meta** (`/u/<usuario>/cercanos`): los jugadores justo encima de ti en tu
  país con su estilo y un mini radar, cuánto pp te falta para tu próxima meta (la realista, que
  alcanzas con 3 plays como tu mejor, o top 500, top 250…)
  y un simulador: "si haces una play de X pp, tu pp total sube Y y quedarías cerca del puesto Z".
- **Recientes y "Para repetir"** (`/u/<usuario>/recientes`): tus plays de las últimas 24 horas,
  también las fallidas, un resumen de la sesión y los mapas que casi fueron tuyos (pocos misses
  pero menos precisión que tu top, o un fail cerca del final), con cuánto pp sumarías.
- **Tu progreso día a día** (`/u/<usuario>/progreso`): gráficas de tu pp y tu puesto (en tu país
  o global) en 7 días, 30 días o todo, con tu meta realista como línea, y lo que subiste en 7 y 30
  días, tu mejor día y tu racha. osu!path guarda una foto al día de quien marca "Este soy yo".
- **Tu lista de práctica** (`/u/<usuario>/practica`): "Practicar" en cada mapa lo guarda con su
  dificultad y mods; osu!path te dice cuáles estás jugando (los intentaste hoy) y cuáles ya
  dominas (A o mejor con la precisión de tu top), y los bajas todos de una vez.
- **Un catálogo para explorar** (`/mapas`): los mapas que osu!path ha medido, con filtros por
  estrellas con mods, BPM, duración, mods y habilidad, y una página por mapa con su radar y los
  tops donde aparece. "Para mi nivel" aplica tu rango cómodo.
- **Tu perfil a mano, sin cuenta:** "Este soy yo" en tu carta te deja en el encabezado, con un
  menú hacia tu perfil, tus cercanos y "Compararme con…". Cada página tiene sus migas de pan, y
  las de un jugador comparten las pestañas Resumen, Cercanos y meta, Recientes, Progreso,
  Práctica y Comparar.

| Inicio                            | Listas                                     | En el celular                                                              | Carta                                      |
| --------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------ |
| ![Inicio](docs/images/inicio.jpg) | ![Listas de mapas](docs/images/listas.jpg) | ![Mejores plays en el celular, en inglés](docs/images/jugador-celular.jpg) | ![Carta de jugador](docs/images/carta.jpg) |

### Cómo funciona

1. **Lee tu top 100.** Cada play pesa como en el pp (0,95 por puesto). De ahí salen tu estilo, tus
   rangos cómodos y cuánto de la dificultad de tus mapas es aim y cuánto speed.
2. **Compara con los mapas de tu rango.** En casi todos los mapas el aim pesa más (~62 %), así que
   tu siguiente paso sale de comparar tu proporción con esa referencia, no con 50/50.
3. **Mira a quienes están cerca.** Lee el top de los 15 jugadores justo encima de ti en tu país,
   descarta los sets que ya jugaste y mide la dificultad con mods de los candidatos.
4. **Te pone una meta.** Con esos mismos jugadores (sin llamadas nuevas) y una página más del
   ranking, calcula cuánto pp te falta para el puesto que elijas y qué tanto tendría que valer una
   play (o tres) para llegar, con la ponderación de osu!.

Las reglas y sus números están en [`docs/decisions.md`](docs/decisions.md) (ADRs osu!path 001 a
024). Un perfil nuevo pide unas 80 llamadas a la API de osu!, y una comparación nueva unas 35, al
ritmo de 60 por minuto que pide osu!. Después queda en caché: el jugador 15 minutos, los atributos de los mapas 30 días.

### Correrlo en local

Requisitos: [Bun](https://bun.sh) 1.4.4 y Node 24. No hace falta base de datos.

```sh
bun install
cp .env.example .env          # completa OSU_CLIENT_ID y OSU_CLIENT_SECRET
bun run osu:check <usuario>   # comprueba las credenciales de osu!
bun run dev                   # http://localhost:3000
```

Con `OSU_API_MOCK=true`, la app responde desde un snapshot de AlmeisZ (y de SCT_WyZN, para
comparar), sin red ni credenciales reales. Así corren las pruebas de punta a punta. `bun run lint`, `typecheck`, `format:check`,
`test` y `test:e2e` son lo mismo que corre el CI.

#### Registrar una aplicación OAuth en osu!

1. Entra a <https://osu.ppy.sh> con tu cuenta y abre **Settings → OAuth → New OAuth Application**.
2. Ponle un nombre (por ejemplo, `osu!path local`). La _Application Callback URL_ no se usa, porque
   osu!path solo lee datos públicos con _client credentials_: sirve `http://localhost:3000`.
3. Copia el **Client ID** en `OSU_CLIENT_ID` y el **Client Secret** en `OSU_CLIENT_SECRET`, en tu
   `.env`. El secreto nunca va al repositorio.

### Descargar los mapas de una lista

En la web, cada mapa tiene su botón **Descargar**, y cada lista, **Descargar todos (N)**, que
pregunta una sola vez dónde guardar:

- **Chrome, Edge u Opera de computador:** eliges una carpeta (por ejemplo la de Songs de osu!) y
  cada `.osz` se escribe ahí apenas llega.
- **Safari, Firefox y el celular:** los mapas bajan en segundo plano y al final un clic guarda un
  solo `.zip` con los `.osz` adentro (en partes si pasa de 500 MB). Descomprímelo y arrastra los
  `.osz` a osu!.

El progreso queda a la vista ("Bajando 3 de 20 · 45 MB") y se puede cancelar; lo que no baja de
ningún mirror queda listado con su enlace directo. Con doble clic al `.osz` se abre en osu!. El
navegador recuerda lo que ya bajaste (lo marca con un check y "Descargar todos" lo salta). En el
celular también se bajan, pero los `.osz` se importan en osu! de computador.

> **Aviso:** los `.osz` vienen de **mirrors de la comunidad** (osu.direct y, de respaldo,
> nerinyan), no de osu! ni de osu!path: la descarga va directo del mirror a tu navegador, sin pasar
> por nuestro servidor. La descarga oficial pide iniciar sesión en osu!, y osu!path no maneja la
> sesión de nadie: cada tarjeta abre la página del mapa en osu!, donde lo bajas con tu sesión. Los
> mirrors pueden limitar o cortar las descargas.

#### Con la terminal

Debajo de cada lista, **¿Usas la terminal?** muestra su comando con **Copiar comando**. El script
usa cuatro mirrors (catboy.best, nerinyan, osu.direct y beatconnect) y lleva su propio registro:

```sh
bun run maps:download --user <usuario> --list estilo   # o pulir, o robar (style, polish, steal)
bun run maps:download 1234567 2345678                  # sets sueltos, por su ID
bun run maps:download --user <usuario> --list pulir --out ~/osu   # otra carpeta
```

Lo que no se pudo bajar queda listado con su link a osu.ppy.sh, para bajarlo a mano con tu sesión.

- La lista se calcula con las mismas reglas de la web, así que pide las credenciales de osu! en
  `.env`. Antes de bajar, imprime la dificultad y los mods de cada mapa, porque un `.osz` trae todas
  las dificultades del set.
- La carpeta por defecto es `~/Downloads/osu-mapas`. El registro `.descargados.txt` de esa carpeta
  guarda lo que ya bajó: osu!lazer borra los `.osz` al importarlos, y el mismo comando sigue donde
  quedó.

### Cómo está hecho

Next.js 16 (App Router) con React 19, TypeScript, Tailwind 4 y Bun. Publicado en Vercel, con
Supabase (Postgres) para el ritmo de llamadas que comparten las instancias, el catálogo de mapas,
que crece con cada perfil que se abre, y el historial diario de los jugadores (una foto al día,
que toma un cron de Vercel). Vitest y Playwright
(con axe) en el CI. Las visitas se miden con Vercel Web Analytics: páginas vistas, país, navegador
y de dónde llega la visita, sin cookies de rastreo. Para los buscadores hay `sitemap.xml` y `robots.txt`; las comparaciones llevan `noindex`. El estado está en [`docs/ESTADO.md`](docs/ESTADO.md); el diseño, en
[`docs/DESIGN.md`](docs/DESIGN.md).

### Contribuir

Lee [`CONTRIBUTING.md`](CONTRIBUTING.md): ramas, Conventional Commits, un PR por funcionalidad y
merge commit.

### Aviso legal

osu!path usa la [API pública de osu!](https://osu.ppy.sh/docs/) y **no está afiliado a osu! ni a
ppy**. osu! es una marca de ppy Pty Ltd. Las portadas de los mapas son de sus autores y se cargan
directamente desde osu!.

### Licencia

[MIT](LICENSE) © 2026 Luis Carlos Almenarez.
