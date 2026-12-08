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

## Fase 1 · Diseño

- **PR 5 · diseño aprobado.**
  - Tokens de los mockups en los dos temas (oscuro por defecto), Fredoka y Nunito, fondo con
    luces y grano, encabezado de vidrio y pie con el aviso de no afiliación.
  - Inicio con buscador (usuario o link), ejemplos y "Cómo funciona".
  - Jugador en bento: carta con tilt, radar, rangos, techo, siguiente paso, mejores plays, y
    listas en pestañas con portadas reales y "Copiar comando".
  - ADR osu!path 008.
- **PR 6 · pulido del diseño.**
  - En celular, las tres pestañas caben (el conteo va debajo del nombre) y el comando queda solo
    como botón.
  - Número y unidad unidos con espacio duro desde `src/lib/format.ts` (`formatPercent`,
    `formatPp`, `formatBpm` y `formatStars`).
  - La inicial del avatar queda debajo de la imagen: se ve mientras carga o si falla.
  - Vista previa del inicio sin tapar el título del mapa, y violeta en el medio del texto
    degradado (token `gradient-mid`).
  - axe en los E2E (inicio y jugador, oscuro y claro). Encontró el contraste del cian claro sobre
    `muted` (4,2:1); el cian claro pasa de `#0E7C99` a `#0B708B` (5:1).
  - `bun scripts/capture-design.ts` toma las 8 capturas y recorre la página antes, porque las
    portadas cargan diferido.

- **PR 7 · carta del jugador como imagen.**
  - `/u/[usuario]/carta.png` (1080 × 1350) con next/og, como el mockup.
  - "Descargar mi carta" en la carta del jugador. "Compartir" manda la imagen en el celular si el
    navegador puede compartir archivos.
  - Imagen Open Graph de 1200 × 630 con la carta a lo ancho, y título y descripción con el nombre y
    el estilo.
  - Fuentes TTF con su OFL en el repo y radar compartido entre la página y la carta.
  - ADR osu!path 010.

## Mantenimiento

- **Next.js 16.4.3 → 16.4.6** (y `eslint-config-next`): cierra los siete avisos moderados que
  afectaban hasta la 16.4.4 (caché, optimizador de imágenes y Edge). Sin cambio de versión mayor ni
  menor; la 16.5.0 todavía no cumple los 7 días de `minimumReleaseAge`.

- **CI más rápido** (ADR osu!path 009): los PRs solo de docs se saltan `checks` (gitleaks sigue
  corriendo siempre), caché de Bun y del build de Next, y Dependabot agrupa también las de
  seguridad.

- **Protección de `main` aplicada en GitHub** (ruleset `main`, desde `.github/rulesets/main.json`):
  solo merge commit (squash y rebase apagados en el repo), `checks` obligatorio, sin force-push ni
  borrado de `main`, sin aprobaciones obligatorias, sin excepciones y sin borrar ramas al mergear.
  Un PR solo de docs se salta `checks` y se puede mergear igual.

- **Menos llamadas a osu!** (ADR osu!path 011):
  - Un perfil en frío pasa de 155 llamadas a 60 o menos, y de 19 s a unos 8 s.
  - Limitador de 60 por minuto para todo el cliente.
  - Usuario y top cada 15 minutos, y la carta en el CDN también 15 minutos.
  - `bun run osu:calls <usuario>` cuenta las llamadas de un perfil en frío.
  - Las listas salen más cortas.

- **Siguiente paso calibrado** (ADR osu!path 012):
  - La proporción de aim del jugador se compara con la mediana de los mapas de su rango de
    estrellas con mods (unos 62 %), no con 50/50, con un margen de 3 puntos.
  - "Para pulir" usa la misma referencia.
  - AlmeisZ sale stamina, SCT_WyZN aim y WakaWakaEP speed.

- **Listas completas otra vez** (ADR osu!path 013):
  - 80 llamadas por perfil en frío (unos 20 s), con 15 jugadores cercanos y 41 candidatos
    medidos.
  - Atributos guardados 30 días.
  - "Para pulir" con mínimo 8 mapas, aflojando el margen de a poco.
  - La estimación cuenta que HD sube las estrellas.
  - `bun run osu:reference` recalcula la tabla del siguiente paso.

- **Español e inglés** (ADR osu!path 014):
  - Español sin prefijo e inglés en `/en`. La primera visita usa el idioma del navegador, y el
    selector ES/EN guarda la elección.
  - Diccionarios propios; las reglas devuelven claves con valores, y los formatos dependen del
    idioma.
  - La carta y la imagen Open Graph salen en el idioma de la página.
  - El balde del limitador sube a 80: un perfil en frío tarda unos 10 s.

- **Listo para publicar** (ADR osu!path 015):
  - Fuera Better Auth y el área privada de la plantilla; Postgres queda opcional.
  - El idioma del navegador decide solo en la portada.
  - Texto de ejemplo del buscador más corto, comando de descarga con nombres en inglés y snapshot
    del modo mock al día (`bun run osu:snapshot`).

- **Publicado en Vercel con Supabase** (ADR osu!path 016): <https://osu-path.vercel.app>.
  - `main` publica a producción y cada PR tiene su vista previa.
  - Las migraciones corren en el despliegue.
  - El limitador de llamadas a osu! se comparte entre instancias por Postgres, con TLS verificado
    contra la CA de Supabase.

- **Repo listo para abrir:**
  - README con resumen en inglés, capturas livianas del sitio publicado (`docs/images/`),
    licencia MIT y CONTRIBUTING.
  - Historial revisado:
    - gitleaks no encontró nada.
    - El único archivo de entorno que entró alguna vez es `.env.example`.
    - El secreto de osu! no aparece en ningún commit.
  - Medido en producción: AlmeisZ en frío carga en ~10,8 s (80 llamadas) y en caliente en
    ~1,2 s. La carta, la imagen de vista previa y `/en` responden, sin errores de CSP.

- **Mejores plays en lista**, al estilo de "Best Performance" de osu!:
  - Cada fila lleva puesto, insignia de rango propia (SS y S plateados con HD), miniatura de la
    portada, título, artista, dificultad, fecha relativa, mods, precisión, estrellas y pp con su
    peso.
  - Se ven 10 filas y "Ver más" abre las 50 del top. Las estrellas de las plays 11 a 50 son
    estimadas y se marcan con "~".
  - En celular, cada fila ocupa dos líneas.

- **Repo público** (ADR osu!path 017):
  - Los workflows de colaboradores externos piden aprobación.
  - Secret scanning con push protection, y alertas y actualizaciones de Dependabot.
  - Commits nuevos con el correo `noreply` de GitHub.
- **Mantenimiento de producción** (ADR osu!path 017):
  - Un cron diario de Vercel mantiene despierta la base de Supabase.
  - Cada vista previa usa su propia dirección como `SITE_URL`.
- **Comparar jugadores** (ADR osu!path 018):
  - `/comparar/[a]/[b]` (y `/en/…`): las dos cartas enfrentadas, el radar con los dos polígonos,
    la diferencia por eje en palabras, los rangos en la misma escala y "Mapas de [b] que tú no has
    jugado".
  - Se llega con "Compararme con…" en el perfil y con "Comparar" en el encabezado (`/comparar`).
  - Imagen Open Graph con las dos cartas y "vs".
  - Una comparación en frío: 35 llamadas y unos 7,7 s (`bun run osu:calls <a> --vs <b>`).
  - SCT_WyZN entra al snapshot del modo mock (`bun run osu:snapshot --rival SCT_WyZN`).
- **Jugadores cercanos y meta** (ADR osu!path 019): `/u/[usuario]/cercanos`, con link desde la
  carta del jugador.
  - Los 15 jugadores justo encima en el país con avatar, puesto, pp, diferencia, estilo y mini
    radar (precisión, BPM y stamina), desde la caché de "Robar pp", sin llamadas nuevas.
  - Meta: la siguiente cifra redonda por defecto, o la que elija el jugador; leerla cuesta una
    llamada como mucho, con caché de un día.
  - Simulador con la ponderación de osu!: cuánto sube el pp total con una play, el puesto
    estimado, y el pp que tendría que valer una play (o tres) para llegar a la meta.
- **Descarga desde el navegador** (ADR osu!path 020):
  - **Descargar** en cada tarjeta y **Descargar todos (N)** en cada lista, con aviso de permiso,
    progreso ("3 de 12") y cancelar. Directo de osu.direct (nerinyan de respaldo), validando "PK";
    si fallan, enlace directo.
  - Lo descargado queda con check (localStorage) y "Descargar todos" lo salta.
  - El comando queda en "¿Usas la terminal?", debajo de la lista.
  - Insignias de rango rellenas con su color (token `grade-ink`).
- **Catálogo de mapas** (ADR osu!path 021):
  - Cada perfil y sus listas guardan en Postgres los mapas que midieron, por combinación de mods:
    set, dificultad, título, artista, mapper, estrellas, aim, speed, BPM y duración efectivos, y
    los tops de jugadores que los tienen con su pp. Después de responder, sin llamadas extra a
    osu!; sin base, el sitio sigue igual.
  - Semilla de 566 mapas (532 dificultades de 467 sets) y 267 tops como migración, generada con
    `bun run catalog:seed`.
- **Meta realista** (ADR osu!path 022): la página de cercanos abre con el mejor puesto que el
  jugador alcanza con 3 plays como su mejor (hasta 3 páginas más del ranking, caché de un día).
  - Los botones Top 500/250/100/50 se quedan; si las 3 plays no pasan a nadie, la meta es la
    siguiente cifra redonda.
  - "Para llegar" no muestra una play de más del doble de la mejor: cuenta plays como la mejor.
- **Comparación con frases neutras** (ADR osu!path 023): las diferencias, la lista de mapas y la
  imagen Open Graph nombran a los dos jugadores en vez de hablarle al primero ("AlmeisZ juega 32
  BPM más lento que SCT_WyZN"). "Compararme con…" del perfil no cambia.
- **Explorar mapas** (ADR osu!path 024):
  - `/mapas` (y `/en/mapas`), con un link en el encabezado: cuadrícula de mapas con filtros de
    estrellas con mods, BPM, duración, mods y habilidad, y orden por popularidad, estrellas o pp.
    Los filtros van en la URL.
  - "Para mi nivel" aplica el rango cómodo del último jugador buscado.
  - `/mapas/[set]`: portada, dificultades con estrellas por mods, radar del mapa con las escalas
    del jugador, en qué tops aparece y con cuánto pp, el botón de descarga y el link a osu!.
  - Las tarjetas de mapa de las listas llevan a esa página.

- **Navegación** (ADR osu!path 026):
  - "Este soy yo" en la carta guarda al jugador en una cookie (solo ID y nombre). El encabezado
    muestra su avatar y un menú con Mi perfil, Cercanos y meta, Compararme con… y "Dejar de ser
    este jugador". En su propia carta dice "Eres tú". "Para mi nivel" usa ese jugador si existe.
  - Migas de pan en toda página que no sea el inicio, con `BreadcrumbList` para buscadores. En
    el celular quedan como "‹ nivel anterior".
  - Pestañas Resumen | Cercanos y meta | Comparar en las páginas de un jugador (después se suma
    Progreso). Salen los botones
    "Jugadores cercanos y meta", "Volver al perfil" y "Todos los mapas".
- **Sin parpadeo** (ADR osu!path 027): el grano pasa a la textura PNG de la carta en una capa fija,
  y los anillos de aproximación (logo, inicio, puesto y comparación) se animan en la GPU y se pausan
  fuera de pantalla. En /u/AlmeisZ, el scroll sube de 83 a 124 fps y la página deja de repintar
  en reposo.
- **Links externos en pestaña nueva:**
  - "Ver en osu!" de la página de un mapa, también cuando el set no está en el catálogo.
  - Las filas de mejores plays.
  - Los enlaces directos de descarga.

  Abren en pestaña nueva con `noopener noreferrer` y avisan a los lectores de pantalla. Una
  prueba recorre seis páginas y falla si un link externo no cumple.

- **Sin `backdrop-filter`** (ADR osu!path 029): `?fx=noblur` quitaba el parpadeo en Brave con
  monitores por DisplayLink, así que el sitio ya no desenfoca nada. El encabezado es casi opaco
  (97 %), pasa AA en los dos temas y el texto de abajo no se lee a través.
- **Sitio liviano en Brave** (ADR osu!path 028): solo el encabezado se desenfoca (sin el
  `saturate` que hacía un destello rosado al pasar la pestaña activa debajo), las luces y el grano
  son el fondo del `body`, y los glows de hover se pintan una vez. En /u/AlmeisZ con Brave, el
  scroll sube de 66 a 113 fps y el peor cuadro baja de 408 a 55 ms. `?fx=` apaga efectos sueltos
  para depurar (`docs/DESIGN.md`).
- **"Descargar todos" sin un diálogo por mapa** (ADR osu!path 025):
  - Chromium pide la carpeta una vez y escribe cada `.osz` apenas llega; los demás bajan en
    segundo plano y guardan un `.zip` (fflate, sin recomprimir; en partes de 500 MB).
  - Progreso con el tamaño ("Bajando 3 de 20 · 45 MB"), cancelar, y los que fallan listados con su
    enlace directo.
- **Recientes y "Para repetir"** (ADR osu!path 030): pestaña Recientes en `/u/[usuario]/recientes`
  con las plays de las últimas 24 horas, también las fallidas (caché de 5 minutos), un resumen de
  la sesión (plays, pasadas, mejor pp y cuántas entraron al top) y "Para repetir": mapas pasados
  con 0 a 2 misses pero con menos precisión que el top, o fallados después del 75 %, con una frase
  del pp que sumarían. 4 llamadas en frío con el token.
- **Historial diario de los jugadores** (ADR osu!path 031):
  - Tabla `player_snapshots` con una foto por jugador y día (pp, puestos, precisión, plays y mejor
    play) y `tracked_players` con los que marcan "Este soy yo".
  - Cada visita a un perfil guarda la foto del día sin llamadas extra, y el cron diario la toma de
    los seguidos: 2 llamadas por jugador.
  - AlmeisZ arranca con 89 días de puesto global sembrados desde `rank_history`
    (`bun run progress:seed`).
- **Progreso** (ADR osu!path 032): pestaña `/u/[usuario]/progreso` con gráficas de pp y de
  puesto (en el país o global, invertido) en SVG propio, rangos de 7 días, 30 días y todo, la
  meta realista como línea, y las cifras de 7 y 30 días, el mejor día y la racha. Tabla para
  lectores de pantalla y lectura con el teclado. En el Resumen, la tarjeta "Esta semana".
- **Lista de práctica** (ADR osu!path 033): "Practicar" en cada tarjeta de mapa, en la página de
  cada mapa y en "Para repetir" guarda el mapa con su dificultad y mods en la lista de "mi
  perfil", en Postgres por ID de osu! (tabla `practice_maps`, con RLS) o en `localStorage` si no
  hay base de datos. Pestaña `/u/[usuario]/practica` con el estado de cada mapa (por jugar,
  jugando o dominado, calculado de recientes y top, o a mano), quitar y "Descargar todos".
- **Visitas con Vercel Web Analytics** (ADR osu!path 034): activado en el proyecto de Vercel y en
  el layout. Páginas vistas sin cookies de rastreo; el CSP no cambia.
- **Buscadores** (ADR osu!path 035): sin `noindex`, `robots.txt` (todo menos la API y las
  imágenes), `sitemap.xml` con el inicio, /mapas, los sets del catálogo y los jugadores seguidos
  en español e inglés con `hreflang`, canonical y alternates en todas las páginas, título propio
  del inicio, descripción propia de cada mapa e imagen Open Graph del sitio para el inicio y
  /mapas.
- **Comparaciones sin indexar** (ADR osu!path 036): `/comparar` y `/comparar/a/b` llevan
  `noindex, follow` y no están en el sitemap; los perfiles siguen indexables.
- **Pulido de Recientes y Práctica:** las frases de "Para repetir" tienen una sola forma ("0 misses
  y 94,37 %: con 97,7 % pasaría de 98 a 102 pp"; sin pp, "igualaría tu top"), ordenadas igual que
  antes por lo que sumarían al total. En el celular, "Descargar todos" muestra el aviso de que los
  .osz se importan en osu! de computador y no "Elige una carpeta…", en Práctica y en las listas.

## Sigue

- Las funcionalidades en curso en sus propias ramas.
- **Ideas para después:** dominio propio, más jugadores medidos para la
  tabla del siguiente paso (`bun run osu:reference`) y otros modos de osu!.

## Pendiente

- **Sentry** (ADR osu!path 034). El código ya está listo y dormido; falta la cuenta:
  1. Aceptar los términos de Sentry en
     <https://vercel.com/luis-almenarezs-projects/~/integrations/accept-terms/sentry?source=cli>.
  2. `vercel integration add sentry --plan am3_f -m name=osu-path -m region=us
-m platform=javascript-nextjs -n osu-path -e production --no-env-pull` (plan Developer,
     gratis), desde una carpeta enlazada al proyecto `osu-path`.
  3. `vercel env ls production`: si la integración dejó el DSN solo como `NEXT_PUBLIC_SENTRY_DSN`,
     crear `SENTRY_DSN` con el mismo valor (`vercel env add SENTRY_DSN production`, pegándolo sin
     imprimirlo). La app lee `SENTRY_DSN` (`src/lib/env.ts`) y `next.config.ts` lo pasa al
     navegador. `SENTRY_ORG`, `SENTRY_PROJECT` y `SENTRY_AUTH_TOKEN` suben los source maps.
  4. Redesplegar producción, lanzar un error de prueba (por ejemplo, un `throw` temporal en una
     ruta), verlo en Sentry y quitar la prueba. Revisar que el CSP no reporte violaciones: el
     origen de Sentry entra solo desde el DSN (`src/proxy.ts`).
