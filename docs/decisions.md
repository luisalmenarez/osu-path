# Decisiones (ADR-lite)

Documento vivo. Cada decisión: contexto, decisión y consecuencia. Lo más reciente arriba. Una
decisión no se edita: si cambia, se escribe una nueva que la reemplaza y la vieja se marca como
reemplazada. **Estándar v2.1** señala dónde la plantilla se aparta del estándar, para actualizarlo.

Un proyecto creado desde la plantilla conserva estas decisiones como su punto de partida y escribe
las suyas encima.

Las decisiones de osu!path van primero, numeradas aparte (`osu!path 001`, `002`…) para no chocar
con las de la plantilla, que siguen abajo desde la 034.

## osu!path 036 · Las comparaciones no se indexan (dic 2026)

**Contexto.** La 035 dejó las comparaciones fuera del sitemap, pero se podían indexar si alguien
las enlazaba. Hay una por cada par de jugadores: muchas páginas casi iguales que compiten con los
perfiles.

**Decisión.** `/comparar` y `/comparar/[a]/[b]`, en los dos idiomas, llevan
`<meta name="robots" content="noindex, follow">` (también cuando un jugador no existe) y siguen
fuera del sitemap. Los links salen seguidos: el buscador llega a los perfiles desde ahí. Los
perfiles no cambian y siguen indexables. Prueba en `tests/e2e/seo.spec.ts`.

**Consecuencia.** Una comparación compartida conserva su vista previa (Open Graph), pero no sale
en los buscadores; quien busque a un jugador llega a su perfil.

## osu!path 035 · Buscadores: sitemap, robots, canonical y hreflang en las dos lenguas (dic 2026)

**Contexto.** El sitio venía de la plantilla con `X-Robots-Tag: noindex, nofollow` en toda
respuesta: ningún buscador lo indexaba. Algunas páginas ya tenían canonical y alternates, otras no
(inicio, /mapas, la página de cada mapa y /comparar), y el inicio y /mapas no tenían imagen para
compartir.

**Decisión.**

- **Sin `X-Robots-Tag`.** `src/app/robots.ts` deja pasar todo menos `/api/`, la carta en PNG
  (`/*/carta.png`) y las imágenes Open Graph (`/*opengraph-image`). Los bots de vista previa
  (Twitterbot, facebookexternalhit, LinkedInBot, Slackbot y Discordbot) respetan robots.txt, así
  que tienen su propio grupo con las imágenes permitidas: si no, un link compartido perdería su
  imagen.
- **`/sitemap.xml`** (`src/app/sitemap.ts`, armado en `src/lib/sitemap.ts`, con pruebas): el
  inicio, /mapas, los jugadores seguidos (los que marcaron "Este soy yo", tabla
  `tracked_players`) y cada set del catálogo, cada uno en español y en inglés con sus `hreflang`
  (`es`, `en` y `x-default`, que es el español sin prefijo). Los sets van del más reciente al
  más viejo, con su `lastmod`. Se corta en 50.000 URLs, el límite de Google por sitemap: con dos
  idiomas, 25.000 páginas; se pierden los sets más viejos. Se rehace como mucho cada hora. Sin
  base de datos, solo el inicio y /mapas.
- **Canonical y alternates** desde un solo lugar, `alternatesFor(locale, path)`
  (`src/lib/i18n/locales.ts`), en todas las páginas del sitio. Los filtros de /mapas (`?mods=…`)
  y la dificultad de un mapa (`?b=&m=`) no cambian el canonical: apuntan a /mapas y al set.
- **Títulos y descripciones propios:** el inicio tiene título propio ("osu!path · Qué mapas de
  osu! jugar después") y cada mapa una descripción con su título, artista, mapper y número de
  dificultades.
- **Imagen Open Graph del sitio** en `[lang]/opengraph-image.tsx` (el banner del sitio, en el
  idioma de la página): la heredan el inicio, /mapas y toda página sin imagen propia. El proxy
  trata `/opengraph-image…` como página del sitio para que la versión en español (`/es/…`)
  llegue a su ruta.

**Consecuencia.** Los perfiles que nadie marcó y las comparaciones se pueden indexar si alguien
los enlaza, pero no están en el sitemap. Pasadas las 25.000 páginas hará falta un índice de
sitemaps (`generateSitemaps`).

## osu!path 034 · Visitas con Vercel Web Analytics, sin cookies; Sentry queda pendiente (dic 2026)

**Contexto.** El sitio se abre a más gente y hace falta saber qué páginas se visitan, sin cookies
de rastreo ni datos personales. Sentry ya viene en la plantilla, apagado hasta que haya
`SENTRY_DSN`, pero crearlo desde el Marketplace de Vercel pide aceptar términos en el navegador.

**Decisión.**

- **Vercel Web Analytics** (`@vercel/analytics`, `<Analytics />` en `src/app/layout.tsx`),
  activado en el proyecto de Vercel. Cuenta páginas vistas, país, navegador, sistema y de dónde
  llega la visita. No usa cookies ni guarda la IP: identifica una visita con un hash del día que
  se descarta a las 24 horas.
- El script y los envíos son del mismo origen (`/_vercel/insights/*`), así que el
  Content-Security-Policy no cambia: el script lo inserta Next con su nonce y `'strict-dynamic'`
  lo deja cargar. Fuera de Vercel (local, CI) el script no existe y no cuenta nada.
- La URL se manda completa: los parámetros del sitio son filtros de `/mapas` y usuarios públicos
  de osu!, no datos personales.
- **Sentry queda pendiente** en `docs/ESTADO.md`, con los pasos exactos. El código no cambia: sigue
  dormido sin `SENTRY_DSN` y ya no manda datos personales (`src/config/sentry.ts`).

**Consecuencia.** Las visitas se ven en la pestaña Analytics de Vercel (plan Hobby: 50.000 eventos
al mes). Una dependencia nueva, de Vercel, sin dependencias propias ni scripts de instalación.

## osu!path 033 · Lista de práctica: "Practicar" en cada mapa, guardada por ID de osu! (dic 2026)

**Contexto.** Un jugador quiere guardar los mapas que va a practicar (de sus listas, del catálogo
o de "Para repetir") y ver cuáles ya está jugando y cuáles ya domina, sin cuenta: el sitio no
tiene login (osu!path 015) y "mi perfil" es una cookie (osu!path 026).

**Decisión.**

- **"Practicar"** (ícono de marcador) en cada tarjeta de mapa (listas del jugador, catálogo y
  Comparar), en la página de cada mapa (una por dificultad, con sus mods) y en "Para repetir".
  Guarda el mapa con su dificultad y sus mods en la lista del jugador de "mi perfil"
  (`osu-path-me`). Sin "mi perfil", el botón abre un aviso con "Este soy yo" (o, donde no hay
  carta, un link al inicio para buscarse) y guarda después de marcarlo.
- **Postgres por ID de osu!**, no por cookie: tabla `practice_maps` (usuario, beatmap y mods como
  llave; set, título, artista, dificultad y el estado manual), con RLS. Escriben tres Server
  Actions (`addToPractice`, `removeFromPractice`, `setPracticeStatus`) que leen el ID de la cookie,
  nunca del formulario. Quien edita la cookie edita esa lista: es tan abierto como "mi perfil"
  (osu!path 015 y 026), y la lista no guarda nada privado.
- **Sin base de datos** (o si falla al escribir), la lista vive en `localStorage` de ese
  navegador (`osu-path:practice:<ID>`), con la misma forma y los mismos cambios
  (`applyChange`). Otro navegador ve "Esta lista vive en otro navegador".
- **Estado calculado solo con recientes y top** (`features/practice/rules.ts`, con pruebas):
  - **Dominado:** una play pasada en el mismo mapa y con los mismos mods, de rango A o mejor, con
    la precisión del top (`hit_accuracy`) o más.
  - **Jugando:** algún intento (pasado o fallado) en las últimas 24 horas.
  - **Por jugar:** lo demás.
  - El estado manual gana; "Automático" lo devuelve al calculado. La lista se ordena jugando, por
    jugar, dominado.
- **`/u/[usuario]/practica`** (y `/en/…`) como pestaña: Resumen | Cercanos y meta | Recientes |
  Progreso | Práctica | Comparar. Con seis, en el celular la fila desplazable de osu!path 032
  dejaba la pestaña actual fuera de la vista: ahí pasan a dos filas, en una píldora de esquinas
  de 24 px, con 14 px de texto y 12 px de relleno; desde `sm`, una fila como antes. Conteo por estado, una fila por mapa con su portada, el estado
  (un `select` si es tu lista, una etiqueta si es de otro) y quitar. "Descargar todos" es el de
  las listas (osu!path 025).
- Las cookies de "mi perfil" pasan de `features/me` a `src/lib/me.ts`, porque las lee también
  `features/practice`. El botón llega a las tarjetas como slot (`MapSlot`, `src/lib/map-slot.ts`)
  compuesto en `app/`.

**Consecuencia.**

- La página cuesta las llamadas de Recientes (usuario, recientes y top, con su caché) y una
  consulta a Postgres; las demás páginas, una consulta para saber qué mapas ya están guardados.
- Un mapa guardado con DT no cuenta las plays sin mods para su estado, y viceversa.
- Lo que se guardó en `localStorage` mientras no había base de datos no se pasa a Postgres cuando
  vuelve.

## osu!path 032 · Pestaña "Progreso": gráficas propias en SVG, cifras de 7 y 30 días y la meta como línea (dic 2026)

**Contexto.** Con el historial diario (osu!path 031), el jugador tiene que ver cómo suben su pp y
su puesto. Los días sembrados solo traen el puesto global.

**Decisión.**

- **`/u/[usuario]/progreso`** (y `/en/…`, el mismo segmento, como `cercanos`), con la pestaña
  Resumen | Cercanos y meta | Recientes | Progreso | Comparar. Con cinco, en el celular la fila se desplaza de lado dentro de su píldora.
- **Cifras** (`features/progress/rules.ts`, con pruebas):
  - **Últimos 7 y 30 días:** pp ganado y puestos subidos, del primer al último día con dato dentro
    de la ventana. Los puestos son los del país; si no hay dos días con puesto en el país, los del
    mundo, y el texto lo dice ("en el mundo"). Sin dos días de pp, los puestos van primero.
  - **Mejor día:** el que más pp sumó frente al día anterior. Un hueco en el historial no cuenta
    como un solo día.
  - **Racha:** días seguidos, hasta el último, con más pp que el anterior. Se rompe si el último
    día es de antes de ayer.
  - El día de hoy usa la lectura en vivo del perfil si su foto todavía no está guardada (se guarda
    después de la respuesta).
- **Dos gráficas, nunca una con dos escalas:** pp en rosado y puesto en cian, invertido (#1
  arriba). El rango (7 días, 30 días por defecto, Todo) y el puesto (en el país o global) van en
  una fila de links (`?rango=7d`, `?puesto=global`) que el servidor vuelve a dibujar, sin
  JavaScript. Sin `?puesto`, el puesto es el del país, salvo que en el rango solo el global tenga
  dos días (el historial sembrado).
- **SVG propio, sin librería:** el trazo se estira con `preserveAspectRatio='none'` y
  `vector-effect: non-scaling-stroke`, y los números, los puntos y la meta van en HTML encima para
  que no se deformen. Los días van por fecha, así que un hueco se ve como hueco. Hay puntos hasta
  31 días; con más, solo la línea y el último.
- **Meta realista de "Cercanos y meta"** (osu!path 022) como línea discontinua: su pp en la
  gráfica de pp y su puesto en la del país. Lee las mismas páginas del ranking, con caché de un
  día. Mientras cargan, las gráficas se ven sin la línea (Suspense).
- **Accesible:** cada gráfica es un `slider` con las flechas, Inicio y Fin, y dice el día y el
  valor, igual que al pasar el mouse. Debajo va una tabla `sr-only` con todos los días y la meta.
- **En el Resumen**, una tarjeta "Esta semana: +X pp · +Y puestos en el país" que lleva a
  Progreso, debajo del bento. Sin base de datos no aparece.

**Consecuencia.**

- La página cuesta una consulta a Postgres y, si la meta no está en caché, las páginas del ranking
  de "Cercanos y meta".
- Mientras un jugador no tenga dos días de pp, las cifras de pp dicen "Aún sin…". Con la semilla
  de AlmeisZ, la gráfica global tiene 90 días desde el primer día.

## osu!path 031 · Historial diario de los jugadores: una foto por día en Postgres (dic 2026)

**Contexto.** Para que un jugador vea cómo sube su pp y su puesto día a día hace falta guardar
cada día lo que osu! dice de él: la API solo da el valor de hoy, más el puesto global de los
últimos 90 días (`rank_history`). No hay historial de pp ni del puesto en el país.

**Decisión.**

- **Dos tablas** en el Postgres que ya está (osu!path 016 y 021), con RLS y sin políticas:
  - `player_snapshots`: una fila por jugador y día (`@db.Date`, el día en `APP_TIMEZONE`) con
    pp, puesto global, puesto en el país, precisión, cantidad de plays y su mejor play (pp y
    beatmap). Toda cifra admite `null`: los días sembrados solo traen el puesto global.
  - `tracked_players`: los jugadores que sigue el cron, solo con su ID de osu! y su nombre
    público.
- **La primera foto del día gana** (`ON CONFLICT DO NOTHING`): la del cron (7 a. m. en
  Colombia) o la de la primera visita. Así el día no cambia según quién abra el perfil.
- **Quién escribe** (`src/lib/player-history.ts`):
  - **Cada visita a un perfil** guarda la foto del día si no existe, con `after()`, sin llamadas
    extra: el perfil ya leyó el usuario y su top. Sin base, o si falla, la página es la misma y
    queda un aviso en el log, como el catálogo.
  - **"Este soy yo"** sigue al jugador (upsert con su ID y nombre) y **"Dejar de ser este
    jugador"** deja de seguir al que nombraba la cookie. Su historial se queda.
  - **El cron diario** (`/api/cron/db-ping`, osu!path 017) hace el ping y toma la foto de los
    seguidos que todavía no la tienen hoy, de cinco en cinco por el limitador compartido. Un
    jugador que osu! no responde queda pendiente para la siguiente corrida, y pasados 45 s deja el
    resto para mañana (la respuesta dice `snapshots` y `pending`).
- **Costo: 2 llamadas por jugador** (usuario y top), más un token por corrida. Medido con
  `bun run osu:calls AlmeisZ --snapshot` contra la API real: 2 llamadas en 0,5 s. Con la ráfaga
  de 80 del limitador caben 40 jugadores de una vez; después, uno cada 2 s.
- **Semilla como migración** (`seed_almeisz_history`), como la del catálogo: la genera
  `bun run progress:seed AlmeisZ` con su `rank_history`. **89 días** de puesto global (del 10 de
  septiembre al 7 de diciembre de 2026); el de hoy lo pone la primera foto real. Los días
  sembrados no inventan pp ni puesto en el país: osu! no los da, y estimarlos con la curva de hoy
  haría bajar un pp que en realidad no bajó. La migración también sigue a AlmeisZ, que marcó
  "Este soy yo" antes de que existiera el seguimiento.

**Consecuencia.**

- El historial empieza el día en que alguien abre el perfil o marca "Este soy yo"; antes solo
  hay lo que dé la semilla.
- Quien marcó "Este soy yo" antes de este cambio no queda seguido hasta que lo marque de nuevo
  (salvo AlmeisZ, por la semilla).
- Sin cuentas (osu!path 015), cualquiera puede seguir o dejar de seguir a cualquier jugador: si
  dos navegadores dicen ser el mismo y uno lo deja, el cron deja de tomarle la foto (las visitas
  la siguen tomando). Es un dato público y la consecuencia es una foto menos al día.
- Un jugador seguido cuesta 2 llamadas al día; con cientos, el cron necesitaría más de una
  corrida o un presupuesto mayor.

## osu!path 030 · Recientes y "Para repetir" en `/u/[usuario]/recientes` (dic 2026)

**Contexto.** El sitio solo leía el top 100: no sabía qué jugó el jugador hoy, ni qué mapas casi
fueron suyos. La API de osu! da las plays de las últimas 24 horas, también las fallidas
(`/users/{id}/scores/recent?include_fails=1`).

**Decisión.**

- **Pestaña nueva** Recientes, entre Cercanos y meta y Comparar (osu!path 026), en
  `/u/[usuario]/recientes`. Vive en `features/profile` (`recent.ts`, `load-recent.ts`,
  `recent-data.ts`), porque comparte las filas y el rango de "Tus mejores plays".
- **Llamadas:** usuario, top y recientes, nada más; en frío son 4 con el token
  (`bun run osu:calls AlmeisZ --recent`, 0,9 s). No pide atributos: las filas muestran la
  dificultad por su nombre, no estrellas. Las recientes se guardan 5 minutos; el usuario y el top,
  15, como en el perfil, y se comparten con él.
- **Las 24 horas las decide osu!**: la API ya devuelve solo ese día, así que no se filtra por fecha
  aquí (y el snapshot del modo mock sirve sin importar la fecha).
- **Filas** como las de "Tus mejores plays": rango (F para las fallidas, con "Falló al 62 %"),
  portada, título, dificultad, mods, precisión, misses, combo, pp si lo tiene y hace cuánto. Llevan
  a osu! en una pestaña nueva.
- **Resumen de la sesión:** plays, pasadas, mejor pp y cuántas entraron al top. Una play entró si
  está en el top por su ID o, como el top se guarda más tiempo que las recientes, si es una pasada
  con pp que supera la del jugador en ese mapa, o la última del top cuando no hay play en ese mapa.
- **"Para repetir"** (`worthReplaying`), un mapa por dificultad y mods, hasta 5:
  - pasado con 0 a 2 misses y con precisión por debajo de la del top (la `hit_accuracy` de osu!,
    el promedio ponderado del top); se elige la pasada más precisa;
  - o fallado después del 75 % de sus objetos y nunca pasado en el día. El avance sale de
    `statistics` (great + ok + meh + miss) sobre `maximum_statistics.great`, que es el total de
    objetos del mapa aunque la play falle;
  - fuera, el mapa ya pasado con la precisión del top;
  - primero los que más pp sumarían, después los fallos que llegaron más lejos.
- **La frase del porqué**, desde las reglas como clave y valores (`ReplayReason`):
  - "0 misses y 94,37 %: con 97,7 % ganarías unos 4 pp" cuando el total ganaría 1 pp o más;
  - "…la play valdría unos 104 pp" cuando la play vale más pero casi no mueve el total (queda al
    fondo del top);
  - "…tu top promedia 97,7 %" en un mapa sin pp (loved, graveyard);
  - "Fallaste al 80 % del mapa: ya casi era tuyo".
- **Estimación del pp con otra precisión:** pp × (precisión del top ÷ precisión de la play)⁷,
  con los mismos misses. Es una aproximación de la fórmula de osu! en mapas de 3 a 5★ (aim casi
  lineal con la precisión, speed a la ~3, la parte de precisión a la 24 sobre los círculos) y se
  queda corta por encima de ~96 %: "unos X pp" no promete de más. Pedir los atributos del mapa
  para la fórmula completa costaría una llamada por mapa. Lo que gana el total sale de
  `weightedPp`, que pasa de `features/ladder` a `src/lib/pp.ts` porque ahora lo usan dos
  features: la play nueva reemplaza la del mismo mapa si vale más, como en osu!.
- **Modo mock:** `fixtures/almeisz-recent.json` con 20 plays reales de AlmeisZ
  (`bun run osu:snapshot --recent`); SCT_WyZN no tiene recientes.

**Consecuencia.**

- El jugador ve su sesión y qué mapas repetir sin salir del sitio, a 3 llamadas de la API.
- La estimación del pp es aproximada: con la API real, AlmeisZ en "Six Seven" DT (98,6 pp a
  94,37 %) llega a unos 126 pp a 97,7 %, y suma unos 4 pp al total.
- La página de otro jugador también dice "Tu sesión", como "Tus mejores plays" en el perfil.
- Una play de hace menos de 5 minutos puede no aparecer todavía.

## osu!path 029 · Sin `backdrop-filter`: el encabezado pasa a ser casi opaco; reemplaza en parte a 028 (dic 2026)

**Contexto.** Con 028 el encabezado era la única superficie desenfocada. En el equipo de quien
mantiene el proyecto (Brave en un Mac, monitores por un dock DisplayLink), el scroll seguía
parpadeando. De los links de `?fx=`, solo `noblur` lo quitaba; `nograin`, `noambient`,
`nosticky`, `noanim` y `no3d` no. Las trazas de Brave y Chrome no muestran el problema: pasa en
la composición hacia esas pantallas.

**Decisión.**

- El sitio no usa `backdrop-filter` en ningún lado. Se borra la utilidad `glass-header`.
- El encabezado usa `bg-header`: la superficie del tema (`card`) al 97 %, con su borde inferior
  `border-border`. Se probó al 94 %: a 390 px se adivinaba la silueta del título y de la píldora
  "Jugador de DT" al pasar por debajo. Al 97 % el texto de abajo queda a 1,07:1 del fondo y no
  se lee.
- **Contraste AA en el peor caso** (el encabezado sobre texto, rosado o cian que pase debajo):
  - texto: 15,6:1 en oscuro y 16,5:1 en claro;
  - texto suave: 7,2:1 en oscuro y 6,4:1 en claro.
- `?fx=` sigue para depurar, sin `noblur`, que ahora se ignora como una opción desconocida.
- **Prueba:** `tests/e2e/repaint.spec.ts` revisa que ningún elemento de /, /u/AlmeisZ/cercanos,
  la comparación y /mapas tenga `backdrop-filter`. Falla contra el main anterior (el encabezado
  tenía `blur(18px)`).

**Consecuencia.**

- Un efecto nuevo de composición (`backdrop-filter`, `filter` sobre áreas grandes,
  `mix-blend-mode`) se prueba en ese equipo con un `?fx=` propio antes de dejarlo por defecto.
- El encabezado ya no deja ver de forma borrosa lo que pasa por debajo. Las luces de ambiente lo
  tiñen apenas.

## osu!path 028 · Sitio liviano en Brave: un solo desenfoque, fondo en el body y `?fx=` para depurar; reemplaza en parte a 027 y la reemplaza en parte 029 (dic 2026)

**Contexto.** Después de 027 el parpadeo seguía en el equipo de quien mantiene el proyecto (Brave
en un Mac con monitores por un dock DisplayLink), y el sitio se sentía pesado. Las trazas de
Chrome salían bien. Medido en Brave real (Playwright con su ejecutable, 1440×900, scroll con la
rueda y el mouse sobre la página), /u/AlmeisZ bajaba a 66 fps, con un cuadro de 408 ms y 17 de más
de 34 ms. Lo que se encontró:

- **Destello rosado bajo el encabezado:** con un scroll corto en el perfil, la pestaña activa
  "Resumen" (rosada) pasa debajo del encabezado. `blur(18px) saturate(150%)` la convertía en una
  mancha rosada detrás del logo que se apagaba unos cuadros después.
- **Vidrio desenfocado en todas partes:** pestañas, chips de las portadas y el botón de descarga
  llevaban `backdrop-filter`, que vuelve a calcular lo que pasa debajo en cada cuadro del scroll.
- **Hovers que repintan:** las tarjetas de mapa y las filas de mejores plays cambiaban
  `border-color` y animaban un `box-shadow` grande al pasar el mouse. Con el mouse quieto y la
  página moviéndose debajo, cada tarjeta que entraba y salía repintaba la sombra.
- **La carta del jugador:** el glow grande iba en la caja que se inclina, y el brillo movía un
  degradado del tamaño de la carta cambiando su posición, que repinta.
- **Capas fijas:** las luces de ambiente y el grano iban en dos capas `fixed` del tamaño de la
  ventana, compuestas otra vez en cada cuadro del scroll.

**Decisión.**

- **Un solo desenfoque, en el encabezado** (utilidad `glass-header`, token `header`): sin
  `saturate`, y más denso que el vidrio (0,86 en oscuro, 0,88 en claro). Pestañas, chips y paneles
  usan `glass`, semitransparente y sin desenfoque.
- **Fondo en el `body`:** las luces de ambiente (tres degradados radiales en posiciones fijas de
  la página) y el grano (la textura PNG de la carta bajo un velo del color de fondo) van en
  `background-image` del `body`, que se propaga al lienzo. Sin capas `fixed`. El grano mide lo
  mismo que en 027 (2,35 contra 2,39). Se borra `AmbientBackground` y la utilidad `grain`.
- **Glow pintado una vez:** el glow y el borde rosado del hover van en un `::after` quieto cuya
  opacidad sube al pasar el mouse (tarjetas de mapa y filas de mejores plays). La sombra grande
  de la carta va en una caja que no se mueve, por fuera de la que se inclina. El brillo de la
  carta es un círculo que se desplaza con `transform`.
- **Portadas:** `next/image` ya las sirve con `loading="lazy"`, `decoding="async"` y su ancho y
  alto, dentro de cajas de alto fijo. Sin cambios.
- **`?fx=` para depurar:** un script en línea (con el nonce del CSP) lee el parámetro antes de
  pintar y pone una clase `fx-*` en `<html>` por cada opción: `nograin`, `noambient`, `noblur`,
  `nosticky`, `noanim`, `no3d`, y `none` para todas. Sin el parámetro no cambia nada. Detalle en
  `docs/DESIGN.md`.
- **Descartado:**
  - `content-visibility: auto` en las listas largas. En Brave subió los layouts y los repintados
    al hacer scroll (cada tarjeta que entra se vuelve a renderizar) y recortaba las sombras.
  - Apagar el `pointer-events` de la página mientras hace scroll: bajaba los repintados, pero se
    tragaba los clics hechos justo después de un scroll (cerraba el menú "mi perfil").
- **Prueba:** `tests/e2e/debug-fx.spec.ts` revisa que sin `?fx=` no haya clases ni cambios, que
  cada opción apague solo lo suyo, que las desconocidas se ignoren y que `none` lo apague todo.

**Consecuencia.**

- Medido en Brave con la build de producción, antes en producción y después en local (fps al
  hacer scroll y peor cuadro):

  | Página     | Normal, antes  | Normal, después | CPU 4x, antes  | CPU 4x, después |
  | ---------- | -------------- | --------------- | -------------- | --------------- |
  | /          | 118 fps, 32 ms | 119 fps, 15 ms  | 120 fps, 16 ms | 120 fps, 16 ms  |
  | /u/AlmeisZ | 66 fps, 408 ms | 113 fps, 55 ms  | 84 fps, 42 ms  | 101 fps, 25 ms  |
  | /mapas     | 109 fps, 89 ms | 121 fps, 17 ms  | 103 fps, 60 ms | 115 fps, 24 ms  |

  En /u/AlmeisZ, los cuadros de más de 34 ms bajan de 17 a 2. En reposo, ninguna página pinta.

- Un `backdrop-filter` nuevo fuera del encabezado necesita su propia medición en Brave.
- Un glow nuevo de hover va en un pseudo-elemento quieto, nunca en un `box-shadow` animado.
- Las luces de ambiente ya no siguen la ventana: se quedan arriba de la página, donde están en
  los mockups.

## osu!path 027 · Fondo y anillos sin repintar: grano PNG fijo y animaciones infinitas en la GPU; reemplazada en parte por 028 (dic 2026)

**Contexto.** El sitio publicado parpadeaba, rápido y corto, al hacer scroll y también en reposo.
Trazas de Performance en Chrome (pantalla de 120 Hz, 1440 px) en producción:

- **En reposo**, /u/AlmeisZ hacía un recálculo de estilo, un layout y un raster en cada cuadro
  (1280 en 10,8 s). La causa: el anillo de aproximación del logo (y los del inicio y de la tarjeta
  del puesto) animaba `transform` y `opacity` sobre un `<circle>` de SVG. Chrome no lleva a la GPU
  la animación de ningún elemento SVG, ni siquiera del `<svg>` raíz, así que la corre en el hilo
  principal y repinta. El logo vive dentro del encabezado de vidrio (`backdrop-filter`), que
  vuelve a desenfocar lo que tiene debajo.
- **Al hacer scroll**, el grano era un `feTurbulence` de SVG sobre toda la altura de la página
  (más de 5000 px en /mapas), dentro de la capa del documento. Cada repintado del documento
  volvía a calcular el ruido. /u/AlmeisZ bajaba a 83 fps, con un cuadro de 218 ms y 14 de más de
  20 ms.

Las luces de ambiente (degradados radiales) se pintan una vez y no aparecieron en las trazas.

**Decisión.**

- **Grano:** la misma textura PNG de 128 px de la carta (`card/grain.png`, osu!path 010), como
  utilidad `grain` de `globals.css`, en una capa `fixed` del tamaño de la ventana: el scroll no la
  repinta. El ruido PNG es opaco y el de `feTurbulence` era translúcido. Para que se vea igual,
  el token `--grain` baja de 0,07 a 0,022 en oscuro y de 0,035 a 0,011 en claro, medido como la
  diferencia de luminancia entre píxeles vecinos sobre el fondo (2,39 contra 2,33).
- **Anillos infinitos:** el anillo animado va en su propio `<svg>`, dentro de un `<span>` que
  lleva `animate-approach`. Chrome anima una caja HTML en el compositor, sin estilo, layout ni
  pintura por cuadro. Los anillos quietos siguen en su SVG.
- **Fuera de pantalla se pausan:** `PauseOffscreen` (`components/shared`, con el hook
  `use-pause-offscreen`) marca su caja con `data-offscreen` mientras no se ve, con un
  `IntersectionObserver`. Una regla de `globals.css` fuera de las capas pone
  `animation-play-state: paused` (dentro de una capa, el shorthand `animation` de las utilidades
  la devolvía a `running`). La usan la ilustración del inicio, la tarjeta del puesto y el
  medallón de la comparación. El logo no la necesita: el encabezado siempre está a la vista.
- **Encabezado:** se queda con su `backdrop-filter`. Sin la animación del logo y sin el ruido
  debajo, ya no fuerza repintados en reposo.
- **Menos movimiento:** la regla de `prefers-reduced-motion` suma `animation-iteration-count: 1`.
  Un anillo infinito de 0,01 ms mostraba un cuadro al azar en cada repintado.
- **Prueba:** `tests/e2e/repaint.spec.ts` revisa que no haya `feTurbulence` ni animaciones
  infinitas sobre elementos SVG, y que el anillo de la tarjeta del puesto se pause fuera de
  pantalla y vuelva a correr al verse. Falla contra el main anterior.

**Consecuencia.**

- Medido en Chrome real con la build de producción, antes en producción y después en local:
  - **/u/AlmeisZ en reposo:** de unos 118 commits por segundo, cada uno con layout y raster, a
    unos 16, sin layout ni raster.
  - **/u/AlmeisZ con scroll:** de 83 a 124 fps; el peor cuadro, de 218 a 15 ms.
  - **/mapas en reposo:** sin layout ni raster (antes, uno de cada uno por cuadro).
  - **/mapas con scroll:** se queda en 120 fps; el peor cuadro, de 26 a 16 ms; los rasters, de
    764 a 196.
- Una animación infinita nueva va sobre una caja HTML, nunca sobre un elemento SVG, y dentro de
  `PauseOffscreen` si puede salir de la pantalla.
- El grano ya no es ruido continuo: la textura se repite cada 128 px, como en la carta.

## osu!path 026 · Navegación: "mi perfil" en una cookie, migas de pan y pestañas del jugador (dic 2026)

**Contexto.** Con perfil, cercanos, comparación y catálogo, el sitio ya es una app: cuesta saber
dónde se está, volver un nivel y tener a mano el propio perfil. No hay cuentas (osu!path 015), y
la página de cada jugador repetía botones sueltos ("Jugadores cercanos y meta", "Volver al
perfil", "Todos los mapas").

**Decisión.**

- **"Mi perfil" sin cuentas:**
  - "Este soy yo" en la carta del jugador guarda una cookie `osu-path-me` con `id:nombre` (un
    año, `httpOnly`, `sameSite: lax`). Nada más: ni datos personales ni nada de osu!. Es una
    preferencia, como el idioma: cualquiera puede decir que es cualquiera, y no abre nada que no
    sea público.
  - La escriben dos Server Actions (`features/me/actions.ts`): `rememberMe`, con el formulario
    validado por Zod, y `forgetMe`. Al ser la acción de un `<form>`, Next devuelve la página ya
    con el encabezado nuevo en la misma respuesta, y funciona sin JavaScript.
  - Con "mi perfil", el encabezado muestra el avatar y el nombre (en el celular, solo el avatar).
    Al tocarlo se abre un menú con Mi perfil, Cercanos y meta, Compararme con… y "Dejar de ser
    este jugador". Es una divulgación (botón con `aria-expanded` y una `nav` de links), no un
    `role="menu"`, porque son links de navegación. Se cierra con Escape (el foco vuelve al botón),
    al tocar afuera o al elegir. En el celular ocupa el ancho de la pantalla debajo del
    encabezado.
  - En la carta del jugador guardado, el botón dice "Eres tú" y no hace nada. Salir se hace desde
    el menú.
  - Los links del menú usan el nombre guardado. Si el jugador se cambia el nombre, osu! todavía
    lo encuentra por el viejo, y volver a tocar "Este soy yo" lo actualiza.
  - **Unificada con "Para mi nivel"** (osu!path 024): `/mapas` usa "mi perfil" cuando existe, y
    si no, el último jugador buscado (la cookie `osu-path-player` del proxy, que se queda para
    quien no ha dicho quién es).
  - El encabezado (`components/layouts`) lee la cookie y compone el menú del feature `me`, como
    lo haría `app/`. La carta del perfil no importa de `me`: recibe el botón como `action`, y lo
    compone la página.
- **Migas de pan** en toda página que no sea el inicio (`components/layouts/site/Breadcrumbs.tsx`):
  - Ejemplos: Inicio › AlmeisZ › Cercanos y meta; Inicio › Mapas › Monochrome Butterfly;
    Inicio › Comparar › AlmeisZ vs SCT_WyZN. Desde la pestaña Comparar de un jugador:
    Inicio › AlmeisZ › Comparar.
  - Marcado accesible: `nav` con `aria-label` ("Migas de pan" o "Breadcrumb"), una lista
    ordenada, y la página actual sin link y con `aria-current="page"`.
  - Para buscadores, el mismo camino como `BreadcrumbList` de schema.org en JSON-LD, con
    direcciones absolutas desde `SITE_URL` (`src/lib/breadcrumbs.ts`, con pruebas). El JSON se
    escapa para que un nombre con `</script>` no cierre la etiqueta. Es un bloque de datos: el
    navegador no lo ejecuta, y el CSP no se queja (lo vigila `csp-guard` en los E2E).
  - En el celular queda solo "‹ [nivel anterior]", con área táctil de 44 px.
  - Reemplazan a "Todos los mapas" de la página del mapa.
- **Pestañas del jugador:** Resumen | Cercanos y meta | Comparar, en `/u/[usuario]`,
  `/u/[usuario]/cercanos`, `/comparar?a=[usuario]` y `/comparar/[a]/[b]` (las del primero).
  - Son links entre páginas, con `aria-current="page"` en la actual. No son `role="tab"`: no
    cambian un panel dentro de la página. Usan el mismo control segmentado que el orden del
    catálogo.
  - "Comparar" abre el formulario de dos jugadores con el primero ya escrito. La página
    `/comparar?a=…` muestra las pestañas de ese jugador.
  - Reemplazan a "Jugadores cercanos y meta" de la carta (su lugar lo toma "Este soy yo") y a
    "Volver al perfil" de cercanos. "Compararme con…" del perfil se queda: es un formulario, no un
    botón suelto.
- El avatar con inicial de respaldo pasa de `features/ladder` a `components/shared/Avatar.tsx`,
  porque ahora también lo usa el encabezado.

**Consecuencia.**

- Siempre se sabe dónde se está y se vuelve un nivel con un toque, también en el celular.
- "Mi perfil" vive en un solo navegador. En otro dispositivo hay que volver a decir quién se es.
- Las páginas con encabezado leen una cookie más, pero ya se renderizaban por petición por el
  nonce del CSP, así que no cambia la caché.
- La página de carga del jugador trae su propio encabezado. Si se abre el menú mientras carga,
  se cierra cuando llega la página.

## osu!path 025 · "Descargar todos" pregunta una sola vez: carpeta en Chromium, un .zip en los demás; reemplaza en parte a 020 (dic 2026)

**Contexto.** "Descargar todos" (osu!path 020) guardaba cada `.osz` con un link `blob:`. Con el
navegador configurado para preguntar dónde guardar, una lista de 20 mapas abría 20 diálogos.

**Decisión.**

- **El camino depende del navegador** (`saveMode` y `pickFolder` en `download.ts`):
  - **Carpeta**, si existe `showDirectoryPicker` (Chrome, Edge y Opera de computador). El
    selector se abre en el mismo clic, antes de cualquier `await`, por el requisito de gesto del
    usuario; empieza en Descargas y recuerda la última carpeta (`id: 'osu-path-maps'`). Cada
    `.osz` se escribe con `createWritable` apenas llega: en memoria vive un mapa a la vez. Un
    archivo con el mismo nombre se reemplaza.
  - **.zip**, en los demás (Safari, Firefox, Chrome de Android) y si el navegador niega el
    selector (una política o un marco). Los mapas bajan en segundo plano y al terminar sale
    "Guardar .zip (N mapas)": ese clic guarda uno solo. Los `.osz` van guardados tal cual
    (`ZipPassThrough` de fflate, método 0): ya son zip.
  - Si la persona cancela el selector, no empieza nada.
- **Más de 500 MB** (`ZIP_PART_BYTES`): el navegador tiene los mapas y el `.zip` en memoria a la
  vez, así que se avisa y se ofrecen partes de hasta 500 MB, en orden, cada una con su botón ("Guardar
  .zip 1 de 2 (12 mapas)"). Un mapa más grande que el límite va en su propia parte.
- **Progreso:** "Bajando 3 de 20 · 45 MB", con el tamaño de lo bajado hasta el mapa anterior
  (`f.megabytes`, MB de 10⁶ bytes). Cancelar sigue igual; en el camino del .zip, lo bajado antes
  de cancelar se puede guardar igual.
- **Los que fallan** en todos los mirrors se listan al final con su enlace directo a osu.direct.
- **Lo descargado:** en carpeta, cada mapa se marca al escribirse; con .zip, al guardar su parte.
  "Descargar todos" sigue saltando lo ya descargado.
- **Sale el aviso** de que el navegador puede pedir permiso para varios archivos: ya no hay
  varias descargas. En su lugar, junto al botón: "Elige una carpeta, por ejemplo la de Songs de
  osu!." o "Al terminar se guarda un .zip: descomprímelo y arrastra los .osz a osu!.", según el
  camino, después de hidratar (el servidor no sabe cuál toca).
- **El botón de cada tarjeta no cambia:** un archivo, una pregunta.
- **Dependencia nueva: fflate 0.8.3.** MIT, sin dependencias ni scripts de instalación, ~178
  millones de descargas por semana. La 0.8.4 salió el 7 de diciembre y no cumple los 7 días de
  `minimumReleaseAge`. Se carga con `import()` solo al guardar el `.zip`.

**Consecuencia.** Una lista entera pide una sola decisión en cualquier navegador. Con .zip, la
memoria crece con la lista (unos 10 a 30 MB por set) hasta guardar, y cambiar de pestaña o de
página pierde lo bajado sin guardar. Si la persona elige la carpeta Songs, osu! (stable) importa
los `.osz` al abrirse o con F5; osu!lazer los importa arrastrándolos. Si Safari o Firefox suman
`showDirectoryPicker`, toman el camino de la carpeta sin cambiar nada.

## osu!path 024 · Explorar mapas: /mapas con filtros en la URL y una página por set (dic 2026)

**Contexto.** Con el catálogo (osu!path 021) hay algo que recorrer sin buscar a un jugador. Hacen
falta una página para filtrarlo y otra por mapa, con el mismo sistema de diseño y en los dos
idiomas.

**Decisión.**

- **Rutas:** `/mapas` y `/mapas/[setId]`, y en inglés `/en/mapas`, con el mismo segmento en los
  dos idiomas como `/u` (osu!path 014). Traducir el segmento (`/en/maps`) pedía reescrituras en
  el proxy por una sola palabra. El encabezado lleva un link "Mapas" (solo el ícono en el
  celular, para que quepa en una fila).
- **Filtros en la URL**, para compartirlos (`?min=4.8&max=5.3&mods=dt&orden=pp`):
  - Estrellas con mods, BPM efectivo y duración (`m:ss` o segundos) como rangos; mods (sin mods,
    DT, HR o HD); habilidad (más aim y más speed pasados los cuartiles de los mapas, 0,651 y
    0,586, como el siguiente paso; más largos desde 2:00); orden por popularidad (tops, luego
    pp), estrellas o pp; y `pagina` de 48 en 48.
  - `features/maps/schema.ts` los valida con Zod. Un valor que no se entiende se ignora, sin
    error, así un link editado a mano igual muestra el catálogo.
  - El formulario es un GET, así que funciona sin JavaScript. Con JavaScript deja fuera de la
    URL los campos vacíos, y una píldora de mods o de habilidad aplica de una vez. En el celular
    los filtros se pliegan detrás de un botón con cuántos hay puestos.
- **Se filtra en memoria** (`features/maps/rules.ts`, funciones puras con sus pruebas): la página
  lee el catálogo entero en cada visita (566 filas hoy), y "más aim" es una razón entre dos
  columnas que Prisma no expresa. Pasadas unas 20 000 filas, el filtro va a SQL (un
  `shortcut:` en `maps-data.ts` lo marca).
- **Un mapa por set** en la cuadrícula: el primero en el orden elegido, como en las listas.
- **"Para mi nivel":** el proxy guarda en una cookie (`osu-path-player`, un año) lo que se buscó
  en `/u?usuario=…`, igual que guarda el idioma. `/mapas` la valida, lee ese perfil (caché de 15
  minutos) y muestra un link con su rango cómodo de estrellas, BPM y duración, redondeado hacia
  afuera, y los mods de su estilo (DT, sin mods o cualquiera). Va en Suspense: un perfil en frío
  no frena el catálogo. El link nombra al jugador, porque puede ser otro que el visitante buscó.
- **Página por set:** portada ancha, título, artista y mapper. Sus dificultades con las
  estrellas de cada combinación de mods; cada una abre su radar y sus cifras (`?b=…&m=DT`). El
  radar del mapa (aim, speed, BPM y duración) usa las escalas del radar del jugador, que pasan a
  `src/lib/skill-scales.ts`. También lista los 30 mejores tops con su pp (cada jugador enlaza a
  su perfil en osu!path), y lleva el link a osu!. Un set que no está en el catálogo dice que aún
  no lo tenemos y enlaza a osu!.
- **Las tarjetas de mapa llevan a esta página:** la `MapCard` de las listas (con su botón de
  descarga) enlaza aquí, y el catálogo, la comparación y el inicio la usan desde `app/`. Las filas de "Tus mejores plays" siguen yendo a osu!,
  porque las plays 11 a 50 no se miden y no están en el catálogo.
- **Descarga:** la página del mapa reutiliza el botón de la descarga desde el navegador
  (osu!path 020) junto al link a osu!.

**Consecuencia.**

- Se puede recorrer el sitio sin buscar a nadie, y una búsqueda con filtros se comparte con el
  link.
- Si la base no está, `/mapas` y la página de un mapa muestran que el catálogo no está
  disponible; el resto del sitio sigue igual.
- Las pruebas E2E dependen de la semilla del catálogo, que el CI aplica con `db:deploy`.

## osu!path 023 · La comparación habla con los nombres de los dos jugadores; reemplaza en parte a 018 (dic 2026)

**Contexto.** La comparación (osu!path 018) le hablaba al primer jugador en segunda persona ("Tu
speed pesa 3 puntos menos", "Mapas de [b] que tú no has jugado"). Pero el link se comparte: quien lo
abre desde WhatsApp o Discord puede ser el segundo jugador, o un tercero, y lee frases que no son
suyas.

**Decisión.**

- Todas las frases de la comparación son neutras y nombran a los dos jugadores, en español e
  inglés: "El speed pesa 3 puntos menos en AlmeisZ que en SCT_WyZN", "AlmeisZ juega 32 BPM más
  lento que SCT_WyZN", "Mapas de SCT_WyZN que AlmeisZ no ha jugado", y lo mismo en la frase de la
  lista, su estado vacío y su carga. Una diferencia en 0 dice "lo mismo en los dos".
- En las cartas, "Tú" y "Rival" se cambian por el puesto global de cada uno.
- El formulario de `/comparar` pide "Primer jugador" y "Segundo jugador".
- La imagen Open Graph cierra con "Compara jugadores en osu!path" en vez de "Encuentra tu ruta".
- "Compararme con…" del perfil se queda igual: ahí sí habla quien está en su propio perfil.
- Las reglas no cambian: `axisGaps` sigue devolviendo el primero menos el segundo, y el diccionario
  recibe los dos nombres.

**Consecuencia.** El link se lee igual sin importar quién lo abra. Las frases son más largas; en el
celular parten en dos o tres líneas, sin desbordes.

## osu!path 022 · Meta realista por defecto y "Para llegar" sin plays fuera de alcance; reemplaza en parte a 019 (dic 2026)

**Contexto.** La meta por defecto de la página de cercanos era la siguiente cifra redonda (osu!path
019). Para AlmeisZ (#969 en Colombia, mejor play de 185 pp) era el top 500: le faltaban 1.126 pp y
"Para llegar" pedía una play de 1.263 pp, un número que no le sirve a nadie.

**Decisión.**

- **Meta realista por defecto:** el mejor puesto del país que el jugador alcanzaría con 3 plays
  del pp de su mejor play (su pp total más lo que esas 3 suman con la ponderación de osu!). Es un
  botón más, "Meta realista" / "Realistic goal", seleccionado cuando la URL no trae `?meta=`; los
  botones de las cifras redondas (las 4 más cercanas por encima) se quedan.
- **Encontrar ese puesto** pide leer el ranking del país, que solo se pagina de a 50. Se parte de
  la página de los cercanos (ya en caché) y se leen **hasta 3 páginas más**: entre dos puestos
  conocidos se interpola, y por encima de todos se extrapola con su pendiente
  (`nextRankingPage`). La meta es el mejor puesto conocido cuyo pp supera ese total, así que
  siempre se tiene su pp exacto y las 3 plays alcanzan. Cada página se guarda un día y la
  comparten todos los jugadores del país. Para AlmeisZ bastó 1 página (la 18): meta #890.
- **Si esas 3 plays no pasan a nadie**, la meta es la siguiente cifra redonda por encima
  (`defaultGoal`), con una línea que lo explica.
- **"Para llegar":** si la play que pide la meta vale más del doble de la mejor del jugador, no se
  muestra. En su lugar: "Con plays como tu mejor (185 pp), unas N". La de tres plays sigue la
  misma regla, y si las dos se reemplazan queda una sola tarjeta. Si ni con 100 plays así alcanza
  (los pesos se desvanecen), dice "no alcanzan". El simulador quita el atajo "La de la meta" en
  ese caso.
- Un puesto que no es cifra redonda se titula "Puesto #892" / "Rank #892", no "Top 892".
- El radar de 3 ejes se queda como está.

**Consecuencia.**

- La página abre con una meta que el jugador puede alcanzar. Cuesta entre 0 y 3 llamadas más que
  antes, una sola vez al día por país y página.
- `bun run osu:snapshot` graba las páginas que lee la meta realista y la de la siguiente cifra
  redonda.

## osu!path 021 · Catálogo de mapas en Postgres, que crece con el uso (dic 2026)

**Contexto.** Para recorrer mapas sin buscar a un jugador hace falta un catálogo que se pueda
filtrar (estrellas con mods, BPM, duración, mods, aim y speed) y ordenar (por tops, estrellas o
pp). El sitio ya mide esos datos: cada perfil pide los atributos de sus 10 mejores plays y cada
lista los de hasta 41 candidatos, pero los deja en la caché de Next (30 días, osu!path 013), que
solo se lee por argumentos y no se puede consultar por filtros.

**Decisión.**

- **Postgres, el de Supabase que ya está** (osu!path 016): la plantilla ya sabe migrarlo en el
  build de Vercel, con RLS y el pooler. Se descartaron:
  - Un JSON en el repo: no crece con el uso y cada mapa nuevo pediría un PR.
  - La caché de Next o un KV del Marketplace: no se pueden filtrar ni ordenar por columnas.
  - Un buscador externo: otro servicio y otra cuenta para unos miles de filas.
- **Dos tablas**, con RLS y sin políticas (solo el servidor las lee):
  - `catalog_maps`: un mapa por combinación de mods canónica (`""`, `DT`, `DTHD`…; NC cuenta como
    DT y CL, SD, PF, NF y TD no cuentan, como en las listas). Set, dificultad, título, artista,
    mapper, estrellas, aim y speed con esos mods, y BPM y duración efectivos (DT × 1,5; HT sin
    ajustar, como el perfil).
  - `catalog_tops`: qué jugador lo tiene en su top y con qué pp (su nombre público de osu!, que el
    sitio ya muestra).
  - `catalog_maps.tops` y `catalog_maps.pp` (la mediana) resumen `catalog_tops`, para filtrar y
    ordenar sin agregar en cada lectura.
- **Crece solo, sin llamadas extra** (`src/lib/map-catalog.ts`):
  - El perfil guarda sus plays con atributos, con el jugador como top. Las listas guardan los
    candidatos medidos y cada top cercano que los tiene. Un jugador cuenta una vez por mapa y
    mods, con su mejor pp.
  - Se escribe con `after()`, después de la respuesta: la página no lo espera. Es una escritura
    idempotente, como la del limitador, y no cambia lo que la página muestra (regla 13).
  - Una transacción con timeout de 10 s y tres sentencias con `unnest` (mapas, tops y el resumen),
    en el mismo orden siempre para que dos visitas no se bloqueen.
  - Sin `DATABASE_URL`, o si la base falla, no se guarda nada y queda un aviso en el log; la página
    es la misma.
  - El mapper sale de `beatmapset.creator`, opcional en el esquema porque los snapshots del modo
    mock no lo traen. Un upsert sin mapper no borra el que ya estaba.
- **Semilla como migración** (`seed_map_catalog`), para que toda base que migra la tenga, la de
  Vercel incluida:
  - La genera `bun run catalog:seed` desde `scripts/data/map-attributes.json`, con los metadatos
    de `/beatmaps` de osu! (50 por llamada, 12 llamadas) y los tops del snapshot del modo mock.
  - **566 mapas** (532 dificultades de 467 sets) y 267 tops. Las filas se insertan sin pisar lo que el sitio haya
    medido antes (`ON CONFLICT DO NOTHING`).

**Consecuencia.**

- El catálogo crece con cada perfil que alguien abre; las páginas `/mapas` lo leen.
- Cada visita a un perfil escribe unas 50 filas después de responder, aunque los atributos
  vengan de la caché: el upsert no cambia nada si el mapa ya estaba igual.
- Un mapa que sale del top de un jugador sigue contando en `catalog_tops` hasta que se limpie.
  Si llega a pesar, se borran los tops viejos por `updated_at`.
- Si la base no responde, el catálogo deja de crecer y el sitio sigue.

## osu!path 020 · Descarga de mapas desde el navegador, directo de los mirrors; el comando pasa a segundo plano (dic 2026)

**Contexto.** Bajar los mapas recomendados pedía la terminal (`bun run maps:download`, osu!path
007), y la mayoría de los jugadores no la usa. La descarga no puede pasar por nuestro servidor: por
el ancho de banda, porque los mirrors bloquean por IP (una función de Vercel comparte IP con
muchas) y para no redistribuir mapas.

**Decisión.**

- **El navegador del jugador baja los `.osz` directo de los mirrors.** Botón **Descargar** en
  cada tarjeta (sobre la portada, al lado del link, no adentro: un botón no puede vivir en un
  link) y **Descargar todos (N)** arriba de cada lista.
- **Qué mirrors permiten leer la descarga desde el navegador (CORS),** probado el 7 de diciembre
  de 2026 con `Origin: https://osu-path.vercel.app` y con `http://localhost:3000`:

  | Mirror                                | CORS                                                        | Resultado                                                                                                                             |
  | ------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
  | osu.direct (`/api/d/<set>`)           | Refleja el origen, también en el 302 a `storage.osu.direct` | El zip llega y empieza por "PK". **Principal.**                                                                                       |
  | nerinyan (`api.nerinyan.moe/d/<set>`) | `*`, también en el 302 a `dl.nerinyan.moe`                  | Respondía 404 a todos los sets probados. Queda de respaldo.                                                                           |
  | beatconnect (`/b/<set>`)              | Fijo en otro origen (`collections.osustuff.ri.mk`)          | El navegador lo bloquea. Fuera.                                                                                                       |
  | catboy.best (`/d/<set>`)              | No se pudo medir                                            | Claro Colombia lo bloquea: su DNS devuelve un certificado de `escudo-claro.claro.com.co`. Fuera de la web; el script lo sigue usando. |

- **Cómo se baja:** `fetch` a osu.direct y, si falla, a nerinyan, cada uno con un tope de 2
  minutos. El archivo solo vale si empieza por "PK"; se guarda desde memoria con un link `blob:`
  y el nombre `<set> <título>.osz`. Si ningún mirror da un zip, el botón pasa a **Enlace directo**
  a osu.direct, que el jugador abre con su clic.
- **CSP:** `connect-src` suma solo `https://osu.direct`, `https://storage.osu.direct`,
  `https://api.nerinyan.moe` y `https://dl.nerinyan.moe`. Una prueba unitaria revisa que todo
  mirror de `download.ts` esté en la política.
- **"Descargar todos":**
  - Baja los mapas de la pestaña activa que faltan, uno tras otro, con 1 s entre cada uno, y
    muestra "Descargando 3 de 12".
  - Antes de empezar avisa que el navegador puede pedir permiso para descargar varios archivos.
  - Se puede cancelar; cambiar de pestaña o de página también la cancela.
  - Un mapa que falla no la detiene: al final dice cuántos no se pudieron y se reintentan con el
    botón de su tarjeta.
  - N cuenta solo los que faltan; con todos bajados el botón dice "Todos descargados".
- **Lo descargado se recuerda en el navegador:** `localStorage` (`osu-path:downloaded`, con
  try/catch; sin almacenamiento, dura la visita), con un check en la tarjeta y sincronizado entre
  pestañas. No reemplaza el registro `.descargados.txt` del script: cada uno conoce solo sus
  descargas.
- **El comando pasa a un desplegable** debajo de la lista: "¿Usas la terminal?" / "Using the
  terminal?", con "Copiar comando". El flujo crítico (c) de osu!path 001 lo abre primero.
- **Texto junto a los botones:** los mapas vienen de mirrors de la comunidad, el `.osz` se abre en
  osu! con doble clic, y la tarjeta abre la página oficial del mapa para bajarlo con sesión. Por
  debajo de `sm` suma que los `.osz` se importan en osu! de computador.
- **Insignias de rango rellenas** (de paso): fondo del color del rango y letras en el token nuevo
  `grade-ink` (blanco en claro, `#140F1F` en oscuro); todos los pares dan 5,8:1 o más.

**Consecuencia.** Bajar un mapa no necesita la terminal ni pasa por nuestro servidor. Medido con
la API real: un set de 13 MB llegó en 3,7 s; un primer intento a un set en frío tardó más de 2
minutos, de ahí el tope por mirror. Cada `.osz` se arma en memoria antes de guardarse (decenas de
MB por set). Si osu.direct cambia su CORS o cierra, la web cae al respaldo y al enlace directo; la
lista se cambia en `download.ts` y en el CSP. El aviso del celular depende del ancho, no del
dispositivo.

## osu!path 019 · Jugadores cercanos y meta en `/u/[usuario]/cercanos`, con la caché de "Robar pp" y una página más del ranking (dic 2026)

**Contexto.** El jugador quiere ver dónde está frente a los de su país y cuánto le falta para su
próxima meta. "Robar pp" ya lee la página del ranking del país alrededor de su puesto y el top de
los 15 jugadores justo encima (osu!path 006, 011 y 013), con caché de un día.

**Decisión.**

- **Página propia** en `/u/[usuario]/cercanos` (y `/en/…`; el segmento no cambia con el idioma,
  como `carta.png`), con un link "Jugadores cercanos y meta" en la carta del jugador. Feature nuevo
  `src/features/ladder/`; la página en `app/` lo compone con el perfil, porque un feature no
  importa de otro.
- **Cercanos sin llamadas nuevas:** la página del ranking y los tops se leen con
  `loadNearby` (`src/lib/osu-api/nearby.ts`), que ahora comparten "Robar pp" y esta página con
  los mismos argumentos, así que es la misma entrada de la caché. Se muestran los 15 de encima, no
  los de abajo: solo los de encima tienen el top en caché, y son a quienes hay que pasar. Si el
  ranking de hace un día todavía pone al jugador entre ellos, se salta (pueden quedar 14).
- **Estilo y mini radar de cada uno** desde su top, con las reglas del perfil (`topSummary`):
  estilo como el del jugador, y un radar de tres ejes, precisión (la del top, ponderada como el
  pp), BPM y stamina, con el del jugador encima como línea. Aim y speed se quedan fuera: piden los
  atributos de cada mapa, de 10 a 15 llamadas por jugador. El avatar sale de `a.ppy.sh/<id>`, sin
  pedir el usuario.
- **Meta:** por defecto, la siguiente cifra redonda por encima (1, 10, 25, 50, 100, 250, 500,
  1.000, 2.500, 5.000, 10.000); se elige con chips o un número (`?meta=250`, validado con Zod y
  entre 1 y el puesto del jugador − 1, hasta 10.000, donde termina el ranking de la API). Su pp
  sale de su página del ranking: una llamada con caché de un día, o ninguna si cae en la página de
  los cercanos.
- **Simulador** (`rules.ts`, lógica pura): el pp total es la suma del top con peso 0,95 elevado a
  la posición, solo las 100 mejores (lo que da la API). Una play nueva entra en su lugar y empuja
  la última; el pp de bonus no cambia y la play se cuenta como un mapa nuevo. El pp que tendría
  que valer una play (o tres iguales) para la meta sale de una búsqueda binaria, redondeado hacia
  arriba. El puesto se estima con los puestos conocidos (las dos páginas leídas y el del
  jugador): justo debajo del último que supera, interpolando entre páginas; por encima de lo
  conocido dice "o más arriba". Corre en el navegador, sin pedir nada al servidor.
- **Diseño:** bento como el perfil. Tarjeta del lugar con borde degradado y círculos de
  aproximación, meta con la cifra en rosado con glow y barra de avance, simulador de vidrio
  (fijo al hacer scroll en escritorio) y la lista con una barra de cuánto pp les lleva cada uno.
  Sin tokens nuevos.
- `bun run osu:snapshot` graba también la página de la meta por defecto (la 10 para AlmeisZ).

**Consecuencia.**

- Desde un perfil ya visitado, la página cuesta como mucho una llamada (la meta). En frío cuesta
  lo mismo que "Robar pp" más esa: unas 17, más las del perfil si tampoco estaba.
- El puesto estimado es aproximado lejos de las páginas leídas, y el pp de la meta puede tener un
  día; si el jugador ya pasó la meta, la página lo dice y sugiere una más alta.
- El radar de los cercanos no es el del perfil (tres ejes, no cinco). Si un día se guardan los
  atributos de sus tops, se puede completar.

## osu!path 018 · Comparar dos jugadores: con los dos perfiles y los más jugados del primero (dic 2026)

**Contexto.** Un jugador quiere ponerse al lado de otro que elige (un amigo, el que está arriba en
su país) y ver en qué se diferencian y qué mapas de ese otro le faltan. "Robar pp" ya hace algo
parecido, pero con los 15 jugadores de arriba del ranking y con unas 80 llamadas en frío.

**Decisión.**

- **Rutas:** `/comparar/[a]/[b]` y `/en/comparar/[a]/[b]`, con el mismo segmento en los dos idiomas
  (el proxy la trata como página del sitio). `a` es "tú". `/comparar` es el formulario de los dos
  jugadores (link "Comparar" del encabezado; en el celular, solo el icono) y el destino de todos
  los formularios: con `?a=…&b=…` válidos redirige a `/comparar/a/b`. En el perfil, "Compararme
  con…" manda al jugador como `a` en un campo oculto. Funciona sin JavaScript, como el buscador.
- **Qué se muestra:**
  - Las dos cartas enfrentadas (pp, puesto en su país, precisión y estilo), con "vs" en el medio y
    un botón para ver la comparación al revés. Rosado para `a` y cian para `b` en toda la página.
  - Un radar con los dos polígonos, con los mismos anillos y escalas del radar del perfil
    (`radar.ts`). Las etiquetas solo nombran el eje; los valores van en la lista de al lado.
  - La diferencia por eje en lenguaje simple (`axisGaps` en `profile/rules.ts`): aim y speed en
    puntos de proporción, precisión en puntos con un decimal, BPM y stamina con el medio de cada
    rango cómodo. La regla redondea igual que el texto, así que una diferencia que se lee 0 dice
    "lo mismo". Devuelve claves y valores (`AxisGap` en `messages.ts`); el texto sale del
    diccionario.
  - Estrellas con mods, BPM efectivo y duración como dos barras sobre la escala de las tarjetas del
    perfil (`SCALES`).
  - "Mapas de [b] que tú no has jugado" (`rivalList` en `recommendations/rules.ts`): las plays del
    top de `b` que lista su perfil (las 50 primeras, con estrellas con mods medidas o estimadas)
    cuyo set no está entre los más jugados de `a` ni en su top. Se ordenan por el mismo ajuste de
    "Para tu estilo" (distancia al medio de los tres rangos de `a`, las estrellas cuentan doble),
    una por set, hasta 20. No se descarta ninguna por estar lejos: el orden ya lo dice. Usa la
    misma tarjeta de mapa, con "#n en su top" y el pp de la play de `b`.
- **Costo:** solo los dos perfiles (usuario, top y 10 atributos cada uno) y los más jugados de
  `a`, con la caché y el limitador de siempre. Las plays de `b` sin atributos medidos usan la
  estimación del perfil (osu!path 011) en vez de pedir atributos nuevos. Medido con
  `bun run osu:calls AlmeisZ --vs SCT_WyZN`: **35 llamadas en frío** (1 token, 2 usuarios, 2
  tops, 20 atributos y 10 páginas de más jugados), los perfiles en 5,5 s y todo en 7,7 s. Si
  alguno de los dos ya tiene su perfil en caché, sus 12 llamadas no se repiten.
- **Carga:** los dos perfiles van en paralelo y la página los muestra primero; la lista de mapas
  llega después, dentro de Suspense, porque leer los más jugados es lo más lento.
- **Estados:** si un jugador no existe, tiene menos de 10 scores u osu! no responde, se dice de
  cuál y se muestra el formulario de nuevo. El mismo jugador dos veces (por nombre o por ID) dice
  "Es el mismo jugador".
- **Imagen Open Graph** (`opengraph-image.tsx` de la página, 1200 × 630): las dos cartas
  enfrentadas con "vs", en el idioma de la página, con las piezas de la carta (`CardParts`). Si
  falta un jugador, el banner del sitio. El `Pill` relleno acepta el tono cian.
- **Modo mock:** SCT_WyZN entra al snapshot (`fixtures/rival.json`, con
  `bun run osu:snapshot --rival SCT_WyZN`), sin más jugados. Así corren las E2E y las capturas.
- **Dónde vive:** las partes de perfil contra perfil en `features/profile` y la lista de mapas en
  `features/recommendations`; la página las compone en `app/`, sin que un feature importe al otro.

**Consecuencia.**

- Comparar cuesta menos de la mitad que un perfil nuevo con sus listas, y con un perfil ya visto
  baja a unas 23 llamadas.
- La lista de mapas solo mira las 50 primeras plays de `b`: más allá no hay estrellas sin pedir
  atributos. Si se quiere el top 100, hay que estimar más plays en el perfil, no pedir más.
- Los más jugados se leen hasta 10 páginas (1.000 mapas): un set jugado antes de eso puede salir
  como "no jugado", igual que en las listas.

## osu!path 017 · Mantenimiento de producción: cron diario para Supabase y la dirección propia de cada vista previa (dic 2026)

**Contexto.** Supabase (plan gratis) pausa el proyecto tras 7 días sin actividad. Con la base
pausada falla el limitador compartido (osu!path 016), que cae al balde por instancia, y fallan
las migraciones del despliegue de producción, que no podría publicar. Además, las vistas previas
de los PRs tenían `SITE_URL` con la dirección de producción, así que su carta y su imagen de
vista previa apuntaban a otra versión.

**Decisión.**

- **Cron diario de Vercel** (`vercel.json`, todos los días a las 12:00 UTC, permitido en Hobby):
  - Llama `GET /api/cron/db-ping`, que hace `SELECT 1`.
  - La ruta va en la API de Hono (`src/api/routes/cron.ts`) y solo existe con `CRON_SECRET` y una
    base: sin el secreto, 404.
  - Vercel manda el secreto como `Authorization: Bearer <CRON_SECRET>`, y la ruta lo compara en
    tiempo constante.
  - `CRON_SECRET` es aleatorio (32 bytes), secreto y solo de producción: los crons solo corren
    ahí.
- **`SITE_URL` en las vistas previas:** `env.ts` usa la dirección del propio despliegue
  (`https://${VERCEL_URL}`) cuando `VERCEL_ENV` es `preview`. La variable `SITE_URL` de vista
  previa se quitó de Vercel; producción y local siguen con la suya.
- **GitHub, ya público:**
  - Los workflows de colaboradores externos piden aprobación antes de correr.
  - Secret scanning con push protection, y alertas y actualizaciones de seguridad de Dependabot.
    Sin estas últimas, el grupo `security` de `dependabot.yml` no hacía nada.
  - La regla de `main` sigue igual: solo merge commit, `checks` obligatorio, sin force-push ni
    borrado. Además se apagó `require_extra_approval_for_unattributed_changes`, que GitHub había
    agregado por su cuenta: es una aprobación obligatoria, y el dueño no puede aprobar sus propios
    PRs.

**Consecuencia.**

- La base recibe al menos una consulta al día aunque nadie visite el sitio.
- Si el cron falla, queda en los logs de Vercel con su 500 (sin detalles internos), y el sitio
  sigue respondiendo.
- Las vistas previas siguen protegidas por la autenticación de Vercel: los bots de vista previa
  de links no las ven, pero la carta descargada y los links internos ya son los de esa versión.

## osu!path 016 · Publicación en Vercel con Supabase; el limitador de osu! compartido en Postgres (dic 2026)

**Contexto.** El sitio se publica en Vercel (plan Hobby), donde cada función puede correr en
varias instancias. El limitador de llamadas a osu! (balde de 80 que se recarga a 1 por segundo,
osu!path 014) contaba por instancia, así que dos instancias en frío podían llegar a 160 llamadas
de golpe.

**Decisión.**

- **Vercel:**
  - El proyecto `osu-path` está conectado al repo de GitHub: `main` es producción, cada PR tiene
    su vista previa, y la dirección es <https://osu-path.vercel.app>.
  - `vercel.json` fija Next.js, `bun install --frozen-lockfile` y `bun run build`. Node sale de
    `engines` (24.x).
- **Supabase** (plan gratis, región iad1, la misma de las funciones), instalado desde el Marketplace
  de Vercel. Las variables que pone la integración se usan como vienen:
  - `POSTGRES_PRISMA_URL` (pooler en modo transacción, puerto 6543) hace de `DATABASE_URL` si esta
    no está (`env.ts`).
  - `POSTGRES_URL_NON_POOLING` hace de `DIRECT_URL` para las migraciones (`prisma.config.ts` y
    `scripts/migrate.ts`).
  - Así ninguna credencial de la base pasa por las manos de nadie.
- **Migraciones en el despliegue:** `MIGRATE_ON_BUILD=true` solo en producción (osu!path 010 de la
  plantilla). Las vistas previas comparten la base, pero no migran.
- **TLS verificado:** Supabase firma con su propia CA, que Node no conoce (`self signed
certificate in certificate chain`). En vez de apagar la verificación, `src/lib/database-url.ts`
  la hace contra el certificado raíz público de Supabase (`prod-ca-2021.crt`, válido hasta 2031).
- **Limitador compartido en Postgres** (`src/lib/osu-api/shared-limiter.ts`):
  - Una fila (`osu_rate_buckets`, con RLS y sin políticas). Cada llamada la actualiza en una sola
    sentencia atómica: recarga los tokens por el tiempo pasado, toma uno y devuelve los que
    quedan.
  - Si no quedan, la llamada queda en deuda y espera a que su turno se recargue. Es una reserva:
    no hay reintentos y se respeta el orden de llegada.
  - Probado con 82 reservas al mismo tiempo: 82 valores distintos, sin dos que tomen el mismo
    token.
  - Si Postgres falla, la llamada usa el balde de su instancia y queda un aviso en el log. El sitio
    sigue respondiendo, al ritmo viejo por instancia.
  - Sin `DATABASE_URL` (en local, en los scripts) se usa el balde en memoria, y el modo mock no
    usa ninguno.
  - Se eligió Postgres sobre un Redis del Marketplace porque la plantilla ya sabe desplegarlo
    (migraciones en el build, pooler y RLS) y no suma otro servicio. El costo es un viaje a la base
    por llamada a osu!, de pocos milisegundos en la misma región.
- **Variables en Vercel:**
  - `SITE_URL=https://osu-path.vercel.app` (producción y vista previa, para que la carta y la vista
    previa del link apunten al sitio publicado).
  - `MIGRATE_ON_BUILD` (producción).
  - `OSU_CLIENT_ID` y `OSU_CLIENT_SECRET` como secretas; las escribió el dueño del proyecto.

**Consecuencia.**

- Publicar es hacer merge a `main`; cada PR se prueba en su vista previa antes.
- Todas las instancias comparten el ritmo de 60 por minuto con ráfagas de 80.
- La caché de datos de Next en Vercel (`unstable_cache`) también se comparte entre instancias:
  usuario y top 15 minutos, atributos 30 días.
- Si un día el certificado de Supabase cambia, hay que actualizar `database-url.ts`; mientras
  tanto el limitador cae a su balde por instancia y el sitio sigue arriba.

## osu!path 015 · Sin usuarios: fuera Better Auth y el área privada de la plantilla; Postgres queda opcional; reemplaza en parte a 015, 030, 031 y 032 de la plantilla (dic 2026)

**Contexto.** osu!path es un sitio público de solo lectura: no tiene usuarios, sesiones ni datos
propios de nadie. De la plantilla quedaban el login, el registro, el panel y los ajustes (sin
enlace desde el sitio), Better Auth con sus tablas, permisos, API keys, la API `/api/v1` con su
límite por IP y un webhook de ejemplo.

**Decisión.**

- **Se quitan:**
  - Las páginas de la plantilla, los features `auth`, `dashboard` y `settings`, y Better Auth
    (`better-auth` y `@better-auth/api-key`).
  - En `src/lib`: sesión, permisos y lectura de la IP del cliente.
  - En la API de Hono: las API keys, `/api/v1/me`, el CORS, el límite por IP y el webhook de
    ejemplo.
  - Los scripts `user:create` y `apikey:*`, y los componentes de formulario que solo usaban esas
    páginas.
  - El proxy ya no revisa la sesión: solo pone el idioma y el CSP.
  - La API de Hono queda con `/api/health` y su documento OpenAPI.
- **Variables:**
  - Se van `BETTER_AUTH_SECRET`, `AUTH_SIGNUP_ENABLED`, `TRUSTED_IP_HEADER`, `CORS_ORIGINS` y
    `WEBHOOK_EXAMPLE_SECRET`.
  - `BETTER_AUTH_URL` pasa a ser `SITE_URL`, la URL pública: la base de la vista previa del link
    y la dirección que imprime la carta.
- **Postgres queda, opcional:**
  - La migración `drop_auth` borra las tablas de Better Auth, y el esquema queda sin modelos.
  - Prisma, las migraciones en el build y la revisión de RLS se quedan para el limitador
    compartido de llamadas a osu! (PR 13): en serverless cada instancia lleva su propio conteo, y
    Postgres es el lugar compartido que la plantilla ya sabe desplegar en Vercel con Supabase.
  - Mientras tanto `DATABASE_URL` es opcional: correr el sitio en local no pide Docker.
- **La E2E de humo** comprueba que `/api/health` responda y que el inicio muestre el buscador.
- **Idioma por navegador solo en la portada:**
  - La elección guardada y el idioma del navegador deciden solo en `/`. Un link directo a un
    perfil (`/u/AlmeisZ`) se abre en el idioma del link (cambia lo dicho en osu!path 014).
- **Comando de descarga en inglés:** `--list` acepta también `style`, `polish` y `steal`, y la
  página en inglés copia esos nombres.
- **Snapshot del modo mock:** `bun run osu:snapshot` regenera `almeisz-nearby.json` con las
  reglas actuales y la API real, a partir del perfil de `almeisz.json`. Las listas del modo mock
  quedan con 12, 15 y 20 mapas, como con la API real.

**Consecuencia.**

- El repo pierde la mitad de la plantilla que no se usaba, y el sitio corre en local con solo las
  credenciales de osu!.
- Si algún día hay cuentas (por ejemplo, para guardar progreso), vuelven con su propio ADR.
- Las decisiones 015, 030 (en lo que toca a sesiones y API keys), 031 y 032 de la plantilla quedan
  como historia.

## osu!path 014 · Español e inglés con diccionarios propios, el español sin prefijo y el inglés en /en (dic 2026)

**Contexto.** El sitio tiene que funcionar en español e inglés, con el español por defecto. La
plantilla no trae librería de i18n. La app usa Server Components y un CSP con nonce. Las reglas
armaban frases en español (el siguiente paso, la frase de cada lista, "Para pulir" aflojado).

**Decisión.**

- **Sin librería: diccionarios en TypeScript**, el enfoque de la guía de Next
  (`node_modules/next/dist/docs/01-app/02-guides/internationalization.md`):
  - `src/lib/i18n/dictionaries/es.ts` y `en.ts`. El inglés se tipa con el tipo del español, y
    `dictionaries.test.ts` revisa que tengan las mismas claves.
  - Una frase con valores es una función que recibe sus valores y el formato del idioma.
  - Se descartó next-intl (4.16.4, compatible con Next 16): sus mensajes ICU se interpretan en
    tiempo de ejecución, sus claves son strings, y las frases de las reglas, con reglas propias de
    decimales y espacios duros, quedaban mejor como funciones tipadas.
  - Sin dependencia nueva, nada cambia en el CSP: no hay scripts nuevos, y los componentes de
    cliente reciben sus textos como props, no un diccionario entero.
- **Las reglas devuelven una clave y sus valores**, nunca texto (`src/lib/i18n/messages.ts`):
  - `nextStep`: la habilidad es la clave, con la proporción de aim, la referencia y el rango.
  - `listSentence`: `style`, `polishMore`, `polishLoosened`, `polishEmpty`, `polishStamina`,
    `polishStaminaLoosened` y `steal`.
  - `polishChip`: `share` o `length`.
  - El estilo del perfil ya no trae su etiqueta: la interfaz la toma del diccionario por su clase
    (`dt`, `nomod`, `mixed`).
  - Las frases por mapa (`reason`) de las listas se quitaron: ninguna pantalla las mostraba.
- **Formatos por idioma** en `src/lib/format.ts` (`formatFor(locale)`): 3.137 pp y 97,70 % en
  español; 3,137 pp y 97.70% en inglés. El espacio duro va antes de pp y BPM en los dos idiomas, y
  antes del % solo en español. Los países salen de `Intl.DisplayNames` en el idioma activo. Los
  términos de osu! no se traducen.
- **Rutas:**
  - Las páginas del sitio viven en `src/app/(site)/[lang]/`. El proxy reescribe por dentro las
    direcciones sin prefijo (`/`, `/u`, `/u/…`) a `/es/…`, y `/es/…` redirige a la dirección sin
    prefijo.
  - En una dirección sin prefijo decide la cookie `osu-path-lang`. Si no hay cookie, decide el
    `Accept-Language` del navegador: si su primer idioma soportado es inglés, redirige a `/en`; si
    no es ninguno de los dos, español.
  - El proxy pasa el idioma en `x-locale` para lo que no lee `[lang]`: el `<html lang>`, la
    pantalla de carga y la de "no encontrado".
  - Login, registro, panel y ajustes (de la plantilla, sin enlace desde el sitio) siguen en español.
- **Selector ES/EN** en el encabezado (`LocaleSwitch`): enlaces a la misma página con `?lang=`. El
  proxy guarda la cookie (un año, `SameSite=Lax`) y redirige a la dirección de ese idioma sin el
  parámetro. Funciona sin JavaScript y conserva el resto de la consulta (`?lista=…`).
- **Carta e imagen Open Graph:**
  - La carta en PNG sigue en `/u/[usuario]/carta.png` y toma el idioma de `?lang=en`. Las rutas
    `.png` no pasan por el proxy. El nombre del archivo no cambia.
  - La imagen Open Graph está bajo `[lang]`. Usa `generateImageMetadata` para que su texto
    alternativo salga del diccionario.
- **Limitador:** el balde sube a 80 llamadas y la recarga sigue en 1 por segundo. Un perfil en frío
  (80 llamadas) sale de una vez y el promedio sostenido sigue en 60 por minuto.

**Consecuencia.**

- AlmeisZ en frío con la API real: 80 llamadas, el perfil en 2,1 s y con las listas en 10,0 s
  (antes 20,2 s).
- Un texto nuevo va en los dos diccionarios. Si falta en uno, fallan TypeScript y
  `dictionaries.test.ts`.
- Las E2E corren con el navegador en `es-CO`. `i18n.spec.ts` cubre:
  - la llegada en inglés según el navegador;
  - el perfil en `/en`;
  - el cambio de idioma y su memoria;
  - la carta en los dos idiomas.
- axe revisa también `/en` y `/en/u/AlmeisZ`.

## osu!path 013 · 80 llamadas en frío para listas completas, "Para pulir" con mínimo 8 y la tabla del siguiente paso por comando; reemplaza en parte a 011 y 012 (dic 2026)

**Contexto.** Con 60 llamadas (011) las listas quedaron cortas. SCT_WyZN tenía 1 mapa en "Para
pulir"; WakaWakaEP, 7 en "Para tu estilo" y 10 en "Robar pp". Se prefieren listas completas,
aunque cuesten más llamadas la primera vez. Con las respuestas guardadas de AlmeisZ, SCT_WyZN y
WakaWakaEP comparé repartos de unas 80 llamadas.

**Decisión.**

- **80 llamadas por perfil en frío:**
  - Fijas: token 1, usuario 1, top 1, ranking 1, más jugados hasta 10 y atributos del perfil 10.
  - Para las listas: 15 jugadores cercanos y 41 candidatos medidos (14 para tu estilo, 12 para
    pulir y los demás para robar).
  - Probé otros repartos:
    - 10 cercanos y 46 candidatos dejaba a WakaWakaEP en 16 en "Robar pp".
    - 20 cercanos y 36 candidatos dejaba a AlmeisZ en 4 en "Para tu estilo".
- **HD sube las estrellas:**
  - En los atributos actuales de osu!, HD sola multiplica las estrellas por 1,066 (63 mapas, entre
    1,04 y 1,09), DT por 1,403 y DT+HD por 1,461.
  - La preselección trataba HD como neutra, y los candidatos de pulir con HD caían fuera de la
    franja al medirlos. Ahora usa un factor por combinación de mods (`estimateStars`).
  - El perfil también cuenta HD entre los mods que cambian estrellas.
- **Ritmo:**
  - El limitador pasa de ventana deslizante a un balde de 60 que se recarga a 1 por segundo.
  - Una ráfaga de 60 sale de una vez y una larga se mantiene en 60 por minuto, como antes.
  - Con la ventana, las llamadas 61 a 80 esperaban casi un minuto (63 s el perfil completo); con el
    balde, unos 20 s.
- **Atributos guardados 30 días** en vez de 7: las estrellas de un mapa rankeado casi nunca
  cambian, así que el costo se paga una vez.
- **"Para pulir" con mínimo 8 mapas** (`POLISH_MIN`) cuando hay candidatos en su franja:
  - Si con "más que los mapas de tu rango" no alcanzan, el margen se afloja 1 punto a la vez, hasta
    6 puntos por debajo de la referencia. Para stamina, 5 s a la vez, hasta 30 s por debajo de la
    mediana.
  - El orden sigue siendo por cuánto piden la habilidad.
  - Las frases dicen la verdad en los dos casos. Un mapa que no supera la referencia dice "cerca del
    X % de los mapas de tu rango". Si la lista se aflojó, su frase dice "los que más aim piden… van
    del X % al Y %".
- **La tabla del siguiente paso se recalcula con un comando:**
  - Pasa a `src/features/profile/maps-aim-share.json`.
  - `bun run osu:reference` la vuelve a escribir con los atributos medidos en
    `scripts/data/map-attributes.json` (`aimShareTable`, tramos de 0,5★, mínimo 30 mapas por tramo),
    sin llamar a osu!.
  - `bun run osu:calls <usuario>` agrega a ese archivo los atributos que mide. La caché de datos de
    Next no se puede leer desde un script ni existe en serverless, por eso los scripts guardan la
    suya.
  - **Cuándo correrlo:** después de medir con `osu:calls` jugadores de otros rangos de estrellas o
    de otros países, cuando osu! cambie el cálculo de estrellas, y antes de cambiar `SKILL_MARGIN`.
    El cambio de la tabla va en su propio PR, con el antes y el después del siguiente paso de
    algunos jugadores.

**Consecuencia.**

- AlmeisZ en frío con la API real: 80 llamadas, el perfil en 2,0 s y con las listas en 20,2 s
  (antes 60 llamadas y 7,9 s).
- Listas con las respuestas de la API real del mismo día:

  | Jugador    | Para tu estilo | Para pulir | Robar pp |
  | ---------- | -------------- | ---------- | -------- |
  | AlmeisZ    | 7 → 12         | 9 → 15     | 17 → 20  |
  | SCT_WyZN   | 12 → 16        | 1 → 8      | 19 → 20  |
  | WakaWakaEP | 7 → 15         | 4 → 8      | 10 → 20  |

- Un segundo perfil en frío dentro del mismo minuto espera al limitador más tiempo. El limitador
  es por instancia del servidor: en serverless no vale entre instancias (pendiente en ESTADO).

## osu!path 012 · Siguiente paso contra los mapas del rango del jugador, no contra 50/50; reemplaza en parte a 002 y 007 (dic 2026)

**Contexto.** La regla v1 (007) pedía speed si el aim del jugador le sacaba 10 puntos a su speed,
como si lo normal fuera 50/50. En los mapas el aim pesa más: de los 496 con atributos guardados al
medir osu!path 011, la mediana de aim / (aim + speed) es 0,623, con cuartiles en 0,586 y 0,651
(desviación de 0,044). Por eso casi todo jugador salía con "Sube tu speed". "Para pulir" comparaba
cada mapa con el top del jugador.

**Decisión.**

- **Referencia: la mediana de la proporción de aim de los mapas, por tramos de 0,5★ de estrellas
  con mods**, en una tabla de la regla (`MAPS_AIM_SHARE`). Sale de esos 496 mapas: 0,627 hasta
  4,5★, 0,615 desde 4,5★, 0,621 desde 5★ y 0,641 desde 5,5★. Se toma el tramo del medio del rango
  cómodo de estrellas del jugador.
  - Es una tabla fija y no un cálculo en cada petición: así no hay llamadas nuevas. Una muestra
    tomada en el momento (los 26 candidatos medidos de las listas) sería más chica y sesgada hacia
    los gustos de los jugadores cercanos, y llegaría después del perfil.
  - Los datos van de 4 a 6,5★, de los vecinos de tres jugadores colombianos. Fuera de ese rango se
    usa el tramo más cercano.
- **Margen de 3 puntos** (`SKILL_MARGIN = 0.03`), con dos datos que coinciden:
  - es la mitad de la distancia entre los cuartiles de los mapas (0,586 y 0,651);
  - es dos veces el error de la proporción del jugador, que se mide con sus 10 mejores plays
    (0,044 / √9 ≈ 0,015).
- **La regla:**
  - si el aim del jugador supera la referencia por 3 puntos o más, la habilidad a pulir es speed;
  - si queda 3 puntos o más por debajo, es aim;
  - si está más cerca, es stamina.
- **"Para pulir" usa la misma referencia:** mapas cuya proporción de la habilidad supera la de los
  mapas del rango; antes la comparaba con la del top del jugador. El chip y la frase comparan con la
  referencia y muestran un decimal si los dos valores redondean igual. `sharePercents` pasa a
  `src/lib/format.ts`, porque ahora lo usan los dos features.

**Consecuencia.**

- Con la API real:
  - AlmeisZ: aim 62,2 % contra 62,1 % en 4,84–5,30★ → stamina.
  - SCT_WyZN: 58,9 % contra 62,1 % → aim, 3,2 puntos por debajo, apenas pasado el margen.
  - WakaWakaEP: 67,4 % contra 62,1 % → speed.
- "Para pulir" con las respuestas guardadas: AlmeisZ 9 (stamina), SCT_WyZN 1 (aim) y WakaWakaEP 4
  (speed). Pedir más speed que el 37,9 % de los mapas es más estricto que pedir más que el top del
  jugador.
- La tabla se recalcula a mano con más datos (por ejemplo, con las respuestas que guarda
  `bun run osu:calls`) cuando haya jugadores de otros rangos.

## osu!path 011 · 60 llamadas a osu! por perfil en frío, a 60 por minuto, y datos del jugador cada 15 minutos; reemplaza en parte a 005, 006 y 007 (dic 2026)

**Contexto.** Un perfil en frío de AlmeisZ, con la API real, hacía 155 llamadas en 19 s (perfil en
6,8 s):

| Tipo                                         | Llamadas |
| -------------------------------------------- | -------- |
| Token                                        | 1        |
| Usuario                                      | 1        |
| Tops (el suyo y 40 cercanos)                 | 41       |
| Ranking del país                             | 2        |
| Más jugados                                  | 10       |
| Atributos (50 del perfil y 50 de las listas) | 100      |

osu! pide unas 60 por minuto. Los atributos y los "más jugados" de la API traen como máximo 100
por página, y ningún campo del score trae las estrellas con mods. Medí con
`bun run osu:calls <usuario>` contra la API real, y comparé variantes con las respuestas guardadas
de AlmeisZ, SCT_WyZN y WakaWakaEP.

**Decisión.**

- **Presupuesto de 60 llamadas por perfil en frío** (con el token): usuario 1, top 1, ranking 1,
  más jugados hasta 10, atributos del perfil 10, tops cercanos 10 y atributos de las listas 26.
- **Ranking en una llamada:** se lee solo la página del jugador justo encima. Si esa página tiene
  menos de 10 jugadores por encima, se lee la anterior y se toman sus últimos 10, que quedan unos
  puestos más arriba.
- **Perfil:**
  - Atributos solo para las 10 mejores plays. Dan la proporción de aim y speed, y enseñan a estimar
    las estrellas de las plays 11 a 50.
  - La estimación usa, por cada combinación de mods que cambian estrellas (DT/NC, HT, HR, EZ y FL),
    la mediana de la relación entre estrellas con mods y estrellas base de las plays del jugador.
    Sin esos mods, las estrellas base son exactas. Sin una play de la cual aprender esa relación,
    la play queda fuera.
  - Resultado: el rango de estrellas de AlmeisZ y WakaWakaEP cambia menos de 0,01★; el de SCT_WyZN,
    unos 0,1★. La proporción de aim se mueve hasta 1,3 puntos.
- **Listas:**
  - 10 jugadores cercanos en vez de 40, y 26 candidatos con atributos (9 para tu estilo y 8 para
    pulir; los demás para robar) en vez de 50.
  - La preselección estima las estrellas con DT con 1,44, la mediana de 377 candidatos (el 80 %
    entre 1,39 y 1,48), y con un margen de 0,25★ en vez de 0,5★. Así se gastan menos atributos en
    mapas que después no entran.
  - Los "más jugados" siguen en 10 páginas: con 5, "Robar pp" de AlmeisZ recomendaba 10 sets que ya
    había jugado.
- **Ritmo:** todo pasa por un limitador del cliente (`src/lib/osu-api/rate-limit.ts`): como máximo
  60 llamadas en cualquier ventana de 60 s, incluidos el token y los reintentos, por orden de
  llegada. Hay uno por cliente: en la app, uno por instancia del servidor; los scripts de Bun
  también lo usan.
- **Frescura:**
  - El usuario y su top se guardan 15 minutos (`unstable_cache`). Antes el usuario no se guardaba y
    el top solo duraba la petición.
  - Lo caro sigue igual: atributos 7 días; tops cercanos, más jugados y ranking, 1 día.
  - La carta en PNG baja su caché del CDN a 15 minutos.

**Consecuencia.**

- AlmeisZ en frío: 60 llamadas, el perfil en 2,0 s y con las listas en 7,9 s. Un segundo perfil
  en frío dentro del mismo minuto espera al limitador.
- Las listas salen más cortas y con otros mapas, porque hay menos candidatos medidos:
  - AlmeisZ: estilo 11 → 7, pulir 6 → 5 y robar 20 → 17.
  - SCT_WyZN: estilo 20 → 12, pulir 4 → 0 y robar 20 → 19.
  - WakaWakaEP: estilo 16 → 7, pulir 14 → 10 y robar 20 → 10.
- "Para pulir" gasta la mayoría de sus 8 atributos en mapas que no piden más de la habilidad: no
  hay un dato del beatmap que prediga la proporción de speed (la correlación con BPM, notas por
  segundo, sliders o AR es de 0,17 o menos). osu!path 012 cambia esa regla.

## osu!path 010 · Carta del jugador como imagen con next/og, junto a su página (dic 2026)

**Contexto.** Cada jugador tiene que poder descargar y compartir su carta como imagen
(`docs/design/mockups/carta.html`, 1080 × 1350), y el link de su página tiene que mostrar una
vista previa en WhatsApp y Discord. next/og (Satori y Resvg) dibuja JSX en PNG, pero sin CSS: solo
flexbox, sin variables, sin grid ni filtros de CSS, y con fuentes TTF, OTF o WOFF estáticas.

**Decisión.**

- **Rutas:**
  - `/u/[usuario]/carta.png` es un Route Handler
    (`src/app/(site)/u/[username]/carta.png/route.ts`), al lado de la página.
  - Es una excepción a 030 ("ningún Route Handler vive fuera del catch-all"): la carta es un
    archivo de la página, igual que su `opengraph-image.tsx`, que Next también sirve como Route
    Handler. No es una API para sistemas de afuera.
  - Responde texto plano con 404 (sin jugador o sin perfil) o 503 (osu! no responde), no Problem
    Details. Las rutas `.png` no pasan por el proxy, y la página ya es pública.
- **Imagen Open Graph:** `opengraph-image.tsx` (1200 × 630) dibuja la misma carta a lo ancho, o un
  banner del sitio si no hay perfil. `generateMetadata` pone el título y la descripción con el
  nombre y el estilo.
  - `metadataBase` y la dirección que imprime la carta salen de `BETTER_AUTH_URL`, la URL pública
    de la app.
- **Fuentes:**
  - Fredoka 600 y 700 y Nunito 700 y 800, estáticas, en `src/features/profile/card/fonts/`, con su
    licencia OFL. Se descargaron de Google Fonts.
  - Se leen una vez, al cargar el módulo (`card-image.tsx`), con `process.cwd()`. Next las incluye
    en el trazado del deploy.
- **Caché:**
  - El perfil sale del loader con la caché de la API de siempre (osu!path 005). `getPlayerProfile`
    pasa a `cache()` de React, para que la página y sus metadatos lo pidan una vez por petición.
  - El PNG no se guarda en el servidor: sale con `Cache-Control: public, max-age=3600,
s-maxage=3600, stale-while-revalidate=86400`, porque pp y puestos cambian con cada play.
  - El avatar se descarga en el servidor (caché de un día) y entra como data URL.
- **Avatar:** solo se acepta de `https://a.ppy.sh`, si carga en 3 s, pesa hasta 2 MB y es PNG o
  JPEG (por sus primeros bytes). Si no, va la inicial. Un avatar GIF muestra la inicial.
- **Colores:** `src/features/profile/card/palette.ts` copia los tokens del tema oscuro: la carta
  siempre es oscura y next/og no lee variables CSS. `palette.test.ts` falla si se separan de
  `.dark` en `globals.css`. El lint de colores se apaga en ese archivo, con la razón.
- **Lógica compartida:**
  - La geometría y las etiquetas del radar pasan a `src/features/profile/radar.ts`; las usan
    `SkillsRadar` y la carta.
  - Los textos de la carta salen de `card-content.ts`, con los formateadores de
    `src/lib/format.ts`. Se suman `formatRank` y `countryName`.
- **Lo que next/og no dibuja, y su reemplazo:**
  - **Grano:** una textura PNG de 128 px en mosaico (`card/grain.png`, ruido fijo) en vez del
    `feTurbulence`.
  - **Luces de ambiente:** degradados radiales sobre toda la imagen, calculados para cada tamaño;
    las cajas de 1100 px del mockup se veían recortadas.
  - **Etiquetas del radar:** texto encima del SVG, porque next/og dibuja el SVG sin las fuentes.
  - **★:** un SVG, porque Fredoka y Nunito no tienen ese glifo.
  - **Grid:** pasa a flex.

**Consecuencia.**

- "Descargar mi carta" es un `<a download>` a la ruta, sin JavaScript.
- "Compartir" en el celular manda la imagen con el menú del sistema si el navegador puede
  compartir archivos (`navigator.canShare`); si no, manda el link. Si el navegador exige compartir
  justo después del toque y la imagen tardó, pide tocar otra vez y la segunda vez sale sin esperar.
- Generar una carta cuesta lo mismo que abrir el perfil, más ~0,3–0,9 s de dibujo.

## osu!path 009 · CI más rápido: saltar los cambios solo de docs, cachés de Bun y de Next (dic 2026)

**Contexto.** El CI tarda entre 2 y 3 minutos por PR y corre completo aunque el PR solo cambie
documentación. Ya tenía `concurrency` con `cancel-in-progress`, la caché del navegador de Playwright
y Dependabot agrupado (better-auth, menores y parches de producción y de desarrollo, y actions).

**Decisión.**

- **Tres jobs:**
  - `changes` mira qué toca el PR (`git diff` contra la rama base).
  - `secrets` corre gitleaks en todos los PRs, porque un secreto también puede quedar en un
    Markdown.
  - `checks` corre todo lo demás, solo si el PR toca algo fuera de `docs/` y de los archivos `.md`.
    Un job saltado reporta éxito, así que, si `checks` es obligatorio, un PR de docs no queda
    bloqueado. Una ejecución manual (`workflow_dispatch`) corre todo.
- **Cachés:** la de paquetes de Bun (`~/.bun/install/cache`, por `bun.lock`) y la del build de Next
  (`.next/cache`, por lockfile y código, con restauración parcial por lockfile). La de Playwright
  sigue como estaba.
- **Dependabot:** las actualizaciones de seguridad también llegan agrupadas en un PR (grupo
  `security`, `applies-to: security-updates`); antes llegaba una por paquete.

**Consecuencia.** Un PR de docs pasa en segundos (changes y secrets). El resto aprovecha las cachés
desde la segunda ejecución con el mismo lockfile. La ruleset de `main`
(`.github/rulesets/main.json`), que exige `checks`, merge commit y prohíbe el force-push, **no está
aplicada en GitHub**: el repo todavía permite squash y rebase. Aplicarla es el paso 2 del README de
la plantilla.

## osu!path 008 · Diseño aprobado: tokens, tema, fuentes, portadas reales y estrellas con mods (dic 2026)

**Contexto.** El PR 5 lleva la web a los mockups aprobados (`docs/design/`, subidos tal cual
llegaron y fuera de Prettier): inicio, jugador en oscuro y en claro, y la carta, que queda para un
PR posterior. Son HTML estáticos con datos de ejemplo y sin interacción.

**Decisión.**

- **Tokens.**
  - Los valores salen de `.t-dark` y `.t-light` de los mockups y van en `src/app/globals.css`,
    conectados a los tokens de shadcn de la plantilla: fondo → `background`, superficie → `card`,
    segunda superficie → `muted`, línea → `border`, texto suave → `muted-foreground`, rosado →
    `primary` y cian → `ring`. Así el login y el dashboard de la plantilla toman el mismo tema.
  - Los tokens nuevos son el cian (`highlight`), el vidrio, la sombra de tile, los glows, las luces
    de ambiente, el grano y el arte de las portadas (`art`, `art-ink`, `scrim`), con sus filas en
    `docs/DESIGN.md`.
  - El inicio, que solo existe en oscuro, usa en claro los mismos tokens del jugador claro.
- **Tema.**
  - Oscuro por defecto, con el botón de cambio en el encabezado.
  - Se usa next-themes, que la plantilla ya traía: guarda la elección en `localStorage` y su script,
    con el nonce de la CSP, pone la clase antes del primer pintado, así que no hay parpadeo. No hizo
    falta una cookie.
  - "Como el sistema" sigue disponible en los ajustes privados de la plantilla.
- **Fuentes** con `next/font` (alojadas en la propia app; la CSP no cambia): Fredoka 500/600/700
  para títulos y cifras, y Nunito 400/600/700/800 para el texto.
- **Portadas y avatares reales**, directo de osu! sin el optimizador de imágenes de Next
  (`unoptimized`): la portada `assets.ppy.sh/beatmaps/<set>/covers/card@2x.jpg`, con un degradado
  encima para leer los chips, y el avatar de `a.ppy.sh`. `img-src` de la CSP suma esos dos dominios
  y `next.config` ya no tiene `remotePatterns`. Si una portada no carga, se usa el arte generado del
  mockup; si el avatar no carga, la inicial.
- **Estrellas con mods en todas las tarjetas**, en lugar de las "base" del mockup, para que se lean
  igual que las tarjetas de rangos y las listas.
- **Escalas fijas** del radar y de las tarjetas de rangos (`SCALES` en las reglas del perfil):
  estrellas 3–7★, BPM 120–260, duración 0:00–3:00 y precisión 90–100 %. En el radar, aim y speed
  son su proporción, y BPM y stamina son el centro de su rango cómodo.
- **Listas en pestañas** (Para tu estilo, Para pulir, Robar pp): la elegida va en `?lista=` con
  `history.replaceState`, que Next sincroniza con `useSearchParams`, sin volver a pedir datos al
  servidor.
- **El grupo de rutas `(site)`** junta el inicio y el jugador con su fondo y su pie. Cada página pone
  su encabezado: el del jugador lleva el buscador. El buscador acepta el link del perfil.
- **Movimiento:** entrada escalonada, barras que se llenan, radar que crece, anillo del logo y tilt
  3D solo en la carta del jugador. Todo se apaga con `prefers-reduced-motion`, y el tilt solo
  responde al mouse.
- **El selector ES/EN queda fuera** hasta el PR del inglés, igual que "Descargar mi carta" hasta el
  PR de la carta.

**Consecuencia.** La interfaz pasa de unas 600 a unas 1.750 líneas, casi todas JSX y CSS. Las
capturas de comparación se generan con Playwright y `OSU_API_MOCK=true` en `docs/design/capturas/`,
fuera de git. Una portada que no exista se registra en la consola del navegador como un 404 antes de
pasar al arte generado.

## osu!path 007 · "Para pulir", siguiente paso, ajustes a las listas y descarga por comando (dic 2026)

**Contexto.** El PR 4 cierra la Fase 0: la tercera lista, el siguiente paso del jugador y la
descarga. El PR 3 dejó tres dudas abiertas: la tolerancia de "Para tu estilo", "Robar pp" sin
estilo (para AlmeisZ, todo DT, los primeros eran nomod) y varias dificultades del mismo set en una
lista. 006 no se edita; esto lo complementa.

**Decisión.**

- **"Para tu estilo"** mantiene la tolerancia de 006: estrellas ±0,25, BPM ±5 % y duración de ×0,75
  a ×1,5.
- **"Robar pp" ponderada por el estilo:** el puntaje de cada mapa es jugadores cercanos que lo
  tienen × pp de referencia × proporción de su familia de mods en el top del jugador. Las familias:
  DT/NC; HT; y sin mods de velocidad (para AlmeisZ, 0,9 y 0,1). No se excluye nada, solo baja.
- **Una dificultad por set en cada lista:** la primera en el orden de esa lista, que es la que mejor
  encaja. El shortlist también toma una por set en cada cupo.
- **Siguiente paso** (`nextStep`, en las reglas del perfil), regla v1 con el aim/speed redondeado a
  puntos de 100:
  - si el aim le saca 10 puntos o más al speed, la habilidad a pulir es speed ("Sube tu speed");
  - si el speed le saca 10 o más al aim, es aim ("Sube tu aim");
  - si están parejos, o no hay atributos, es stamina ("Aguanta mapas más largos").
  - Cada uno trae una frase con los números del jugador.
- **"Para pulir":**
  - Mismo pool, en cualquier mod.
  - Estrellas con mods entre 0,8★ y 0,2★ por debajo del mínimo cómodo.
  - Solo mapas que piden más de la habilidad que el top del jugador. Para speed o aim, la proporción
    `speed / (aim + speed)` (o la de aim) por encima de la suya; para stamina, la duración efectiva
    por encima de su mediana ponderada (`medianLength`, nueva en el perfil).
  - Primero los que más la piden. Máximo 20, una por set.
  - El siguiente paso se muestra arriba de la lista.
- **Cupos de atributos: 50 llamadas como máximo para las tres listas** (antes 40 para dos):
  1. Hasta 15 para "Para tu estilo": su estilo, con BPM y duración ya en la zona; los más repetidos
     primero.
  2. Hasta 15 para "Para pulir": estrellas estimadas en su ventana, primero las más cercanas a su
     centro (por cuántos tops los tienen se iban a mapas de ~5★); para stamina, también más largos
     que la mediana.
  3. El resto para "Robar pp", por su puntaje.
  - Las ~50 llamadas de atributos del perfil (su top 50) son aparte, como en 002.
- **Descarga por comando:** `scripts/download-maps.ts` (`bun run maps:download`), del script que ya
  se usaba.
  - Dos formas: sets sueltos por ID, o `--user <usuario> --list estilo|pulir|robar`.
  - Mantiene lo que funcionaba: cuatro mirrors de terceros en orden con User-Agent de navegador, el
    archivo solo vale si empieza por "PK", registro `.descargados.txt` en la carpeta (también de los
    `.osz` que ya estén), 1,5 s entre descargas, un reintento tras 60 s si la mitad de los mirrors o
    más frenan, y parada limpia si siguen bloqueando.
  - La carpeta por defecto es `~/Downloads/osu-mapas`; `--out` la cambia.
  - Del script viejo no pasan las cuentas fijas, la lista fija de jugadores ni los rangos de
    estrellas de `--robar`: la lista sale de las reglas.
  - En la web, cada lista muestra su comando con un botón **Copiar comando** (portapapeles del
    navegador; si no hay permiso, pide copiarlo a mano). El usuario va entre comillas simples si
    tiene caracteres que la shell interpretaría.
- **Los features no dependen de Next para leer de osu!:** `load-profile.ts` y `load-lists.ts`
  reciben la API (`OsuApi`, `src/lib/osu-api/api.ts`). La web les pasa la API con caché de
  `server.ts`, por medio de `profile-data.ts` y `recommendations-data.ts`, que suman el estado "osu!
  no responde"; el script les pasa el cliente simple. Así el script calcula las listas igual que la
  web sin importar `server-only` ni `unstable_cache`.

**Consecuencia.** Medido con AlmeisZ: el siguiente paso es speed (aim 61 % y speed 39 %).
"Para pulir" sale corta con la API real (6 mapas): de los 15 cupos, varios quedan fuera por
estrellas reales o porque no piden más speed que su top. Si hace falta más, se suben sus cupos sin
pasar de 50, o se relaja la ventana. El script sin caché vuelve a pedir todo en cada corrida (~150
llamadas). Los mirrors son de terceros: si cierran o cambian, la lista se cambia en el script.

## osu!path 006 · Listas "Para tu estilo" y "Robar pp" desde los jugadores cercanos del país (dic 2026)

**Contexto.** El PR 3 agrega las dos primeras listas de mapas en `/u/[usuario]`, a partir del perfil
(osu!path 002). Los mapas salen de los tops de los jugadores que están justo encima en el ranking
del país: son mapas que alguien de un nivel parecido ya convirtió en pp. La API pide no pasar de 60
peticiones por minuto, así que el número de llamadas por perfil manda en los umbrales.

**Decisión.** Las reglas son funciones puras en `src/features/recommendations/rules.ts`:

- **Jugadores cercanos:** los 40 que están por encima del jugador en el ranking de performance de
  su país, del puesto anterior hacia arriba. Las páginas del ranking (de 50) salen del rank de país:
  el puesto 971 lee las páginas 19 y 20. Sin rank de país, o en el puesto 1, no hay listas.
- **Candidatos:** cada mapa de esos tops, agrupado por beatmap y mods de dificultad (NC cuenta como
  DT; CL, SD, PF, NF y TD se ignoran), con cuántos tops lo tienen y un **pp de referencia: la
  mediana** de sus pp. Se excluyen los sets que el jugador ya jugó: sus 1000 mapas más jugados (10
  páginas, o hasta que se acaben) y su top 100.
- **Shortlist para los atributos (40 llamadas como máximo):**
  1. Primero, un filtro por estrellas base multiplicadas por un factor aproximado de sus mods (DT ×1,4,
     HR ×1,1, HT ×0,75, EZ ×0,8): entre el piso del rango cómodo y el alcance de "Robar pp", con 0,5★
     de holgura.
  2. Hasta 20 cupos son para candidatos del estilo del jugador cuyo BPM y duración efectivos (que se
     conocen sin atributos) ya caen en su zona.
  3. El resto, para los que aparecen en más tops y, a igualdad, más pp.
- **Estilo:** un jugador de DT recibe mapas con DT; uno nomod, mapas sin DT ni HT; uno mixto,
  cualquiera. Solo DT acelera (×1,5 en BPM, ÷1,5 en duración), como en el perfil.
- **"Para tu estilo":** mapas de su estilo que, con sus mods, caen en los tres rangos cómodos con
  tolerancia: estrellas ±0,25, BPM ±5 % y duración de ×0,75 a ×1,5. Van primero los más cercanos
  al centro de los rangos originales (las estrellas pesan el doble).
- **"Robar pp":** mapas cuyo pp de referencia supera la play #50 del jugador (o la última, si su
  top es más corto) y cuyas estrellas con mods no pasan del techo (estrellas del top 10) + 0,3★.
  Van primero los que están en más tops y, a igualdad, los de más pp. No filtra por estilo.
- Máximo 20 mapas por lista. Cada uno lleva una línea con el motivo y el link al set en osu.ppy.sh.

**Consecuencia.** Medido con AlmeisZ (puesto 971 de Colombia): 2.071 candidatos, 16 mapas en "Para
tu estilo" y 20 en "Robar pp". **Las franjas sin tolerancia dejaban "Para tu estilo" vacía**: el
rango de percentil 25 a 75 es estrecho (BPM 187,5–198), y solo 6 de 227 candidatos de DT caían en
las tres franjas sin tolerancia. Una lista en frío hace unas 92 llamadas (2 de ranking, 40 tops, 10
de más jugados y 40 de atributos), además de las ~52 del perfil: más de las 60 por minuto que pide
la API, aunque muy por debajo de su límite duro. Con el caché (osu!path 005), la segunda vez hace 2
(el usuario y su top). Los umbrales se ajustan con jugadores reales.

## osu!path 005 · Caché de la API de osu! con `unstable_cache`, por argumentos; reemplaza el caché de 002 (dic 2026)

**Contexto.** 002 cacheaba los atributos con el fetch cache de Next, cuya clave incluye el header
`Authorization`: cada token nuevo (uno por instancia, renovado cada día) volvía a llenar el caché.
Las listas del PR 3 suman tops de 40 jugadores, sus mapas más jugados y el ranking del país. En Next
16 hay dos caminos:

- **`'use cache'`** exige activar `cacheComponents`, que cambia el modelo de render de toda la app:
  prerender parcial, `<Activity>` en la navegación y datos del request (el `headers()` del nonce
  en el layout raíz) dentro de Suspense. Además guarda en memoria por defecto, y la documentación
  dice que en serverless las entradas típicamente no persisten entre peticiones y que no pasan de
  un deploy al siguiente.
- **`unstable_cache`** sigue en Next 16 (su documentación lo da por reemplazado por `'use cache'`).
  Usa el caché de datos persistente de Next, el mismo del fetch cache, y la documentación lo
  recomienda para datos que deben persistir entre deploys. Su clave son los argumentos de la
  función.

**Decisión.**

- `src/lib/osu-api/server.ts` envuelve el cliente con `unstable_cache`, sin `cacheComponents`. La
  clave es la función y sus argumentos, nunca el token:
  - atributos por beatmap y mods: 7 días (no cambian);
  - top de otro jugador, mapas más jugados y páginas del ranking: 1 día.
- El usuario y el top propio no se cachean entre peticiones: pp y ranks cambian con cada play. El
  top propio usa `cache` de React para pedirse una sola vez por petición, aunque lo lean el perfil
  y las listas.
- La clave incluye si es la API real o el snapshot (`OSU_API_MOCK`), para que nunca compartan
  entradas.
- Las peticiones a la API van con `cache: 'no-store'` y timeout de 10 s; el caché es el de
  `unstable_cache`.

**Consecuencia.** Medido en el build de producción con la API real:

- Primera vez: el perfil aparece a los 10 s y las listas a los 20 s, cada uno con su esqueleto.
- Segunda vez: 0,8 s.

Si una versión futura de Next quita `unstable_cache`, el reemplazo es `'use cache: remote'` con un
handler persistente, o activar `cacheComponents` en un PR propio que adapte el layout de la
plantilla.

## osu!path 004 · Un PR por funcionalidad completa, con unas 800 líneas de código; reemplaza en parte a 005 (dic 2026)

**Contexto.** El límite de 400 líneas (005) obligó a partir el perfil del jugador en dos PRs: uno
con el cálculo sin pantalla y otro con la pantalla. Ninguno de los dos se podía probar ni revisar
como funcionalidad completa, y el primero dejaba código sin usar en `main`.
**Decisión.** Un PR entrega una funcionalidad completa: lógica, pantalla, pruebas y documentación
juntas. La referencia es de unas 800 líneas de código, sin contar pruebas, fixtures, documentación
ni lockfiles (tampoco el código generado). Si un PR va a pasar mucho de eso, se avisa a Lucho antes
de abrirlo, con una propuesta para dividirlo. De 005 sigue lo demás: Conventional Commits y merge
commit, nunca squash, rebase ni force-push.
**Consecuencia.** Los PRs son más grandes, pero cada uno se prueba de punta a punta. La revisión
mira con más cuidado el código y no las pruebas ni los fixtures. La regla 33 de `CLAUDE.md` y la
checklist de `.github/pull_request_template.md` cambian con esta decisión. Desde el PR 2 (perfil
del jugador), que vuelve a ser un solo PR.

## osu!path 003 · Buscador y perfil públicos en `/` y `/u/[usuario]` (dic 2026)

**Contexto.** El flujo crítico (a) de osu!path 001 es escribir un usuario y ver su perfil, sin
login. La plantilla protege toda página salvo `/login` y `/register`, y `/` redirigía al dashboard.

**Decisión.**

- `/` (el buscador) y `/u` con todo lo que cuelga de él entran a `PUBLIC_PATHS`
  (`src/config/routes.ts`), que es lo que lee `src/proxy.ts`. El login, el registro y el dashboard
  siguen como en la plantilla.
- El buscador es un formulario `GET` a `/u?usuario=…`, que funciona sin JavaScript. `/u` valida el
  texto con `playerQuerySchema` y redirige a `/u/[usuario]`, o de vuelta a `/` si viene vacío. No
  hace falta una Server Action: no se escribe nada.
- `/u/[usuario]` es un Server Component que lee con `getPlayerProfile` (osu!path 002) y muestra
  cuatro estados: el perfil, "No encontramos a ese jugador", "Aún no hay suficientes plays" (menos
  de 10 scores) y "osu! no responde". Mientras llegan los datos, `loading.tsx` muestra un
  esqueleto que respeta `prefers-reduced-motion`.
- Los avatares pasan por el optimizador de imágenes de Next (`remotePatterns` para `a.ppy.sh` y
  `osu.ppy.sh/images`), así el navegador solo carga imágenes del mismo origen y la CSP no se abre a
  otro dominio. La bandera es el emoji del país más su nombre en es-CO (`Intl.DisplayNames`).
- El E2E del flujo (a) corre con `OSU_API_MOCK=true`, que Playwright le pasa al servidor que
  levanta, y busca "almeisz" en minúsculas para probar que el nombre no distingue mayúsculas.

**Consecuencia.** Un jugador con un nombre solo de números se busca como ID (lo mismo que hace
`osu:check`). Windows no dibuja los emojis de bandera y muestra las letras del país, pero el nombre
del país sigue al lado. En local, `bun run test:e2e` reutiliza un `bun run dev` que ya esté
corriendo; si corre contra la API real, el E2E falla porque el perfil no es el del snapshot.

## osu!path 002 · Perfil del jugador desde su top 100; el cliente de osu! pasa a `src/lib` (dic 2026)

**Contexto.** El PR 2 calcula el perfil de juego de un jugador (estilo, rangos donde rinde, relación
aim/speed y techo) para mostrarlo en `/u/[usuario]` y, después, para elegir mapas. El loader del
perfil vive en `src/features/profile`, y la regla 11 no deja que un feature importe de otro
(`src/features/osu-api`, osu!path 001). La API pide no pasar de 60 peticiones por minuto.

**Decisión.**

- **El cliente de osu! se mueve a `src/lib/osu-api`**, sin cambios de comportamiento: es
  infraestructura que usan el perfil, las listas del PR 3 y los scripts. Reemplaza la ubicación que
  daba 001; el resto de 001 sigue.
- **Cada play pesa como en el pp: 0,95^posición** en el top (la primera pesa 1). Las reglas son
  funciones puras en `src/features/profile/rules.ts`:
  - **Estilo:** proporción ponderada de plays con DT o NC, con HR, con HD y sin mods de velocidad
    (ni DT, NC, HT ni DC). Etiqueta: "Jugador de DT" si DT/NC llega al 60 %, "Jugador nomod" si las
    plays sin mods de velocidad llegan al 60 %, y "Mixto" si no.
  - **Rango cómodo:** del percentil 25 al 75 ponderado de las estrellas con mods, el BPM efectivo
    (×1,5 con DT/NC) y la duración efectiva (`total_length` ÷1,5 con DT/NC). HT no se ajusta todavía,
    y un DT con velocidad personalizada de lazer cuenta como ×1,5.
  - **Aim/speed:** promedio ponderado de `aim / (aim + speed)`.
  - **Techo:** la play de más pp y el promedio de estrellas con mods del top 10.
  - Con menos de 10 scores no hay perfil.
- **Atributos solo para las 50 mejores plays**, de a 5 en paralelo: son el ~93 % del peso total y
  50 llamadas por perfil caben en el límite de uso. Las estrellas, el aim/speed y el techo usan solo
  las plays con atributos. Un mapa sin atributos (404) se omite sin tumbar el perfil.
- **Caché:** las peticiones de atributos van con `cache: 'force-cache'` y `revalidate` de un día
  (el fetch cache de Next); el token y los datos del jugador nunca se cachean. Toda petición tiene 10
  s de timeout. Si la API responde con error, se agota el reintento del 429, no responde a tiempo o
  la red falla, el loader devuelve "osu! no responde" y lo registra en el log, sin el error crudo.
- **`OSU_API_MOCK=true`** responde la API desde un snapshot real de AlmeisZ
  (`src/lib/osu-api/fixtures/almeisz.json`: perfil, top 100 y atributos de las 50 mejores), sin red.
  Lo usan las pruebas, el E2E y el CI; ahí cualquier otro jugador "no existe".

**Consecuencia.** El caché de Next usa como clave la URL, el método, los headers y el cuerpo, y el
`Authorization` cambia con cada token (uno por instancia del servidor, renovado cada día): cada
token nuevo vuelve a llenar el caché. Medido en local: 8–10 s la primera vez que se ve un perfil y
menos de 1 s después. Si en producción pesa, el siguiente paso es cachear por mapa y mods con
`'use cache'` o `unstable_cache`, en un ADR nuevo. Los umbrales (60 %, percentiles, 50 llamadas) se
ajustan con jugadores reales.

## osu!path 001 · Qué es osu!path, alcance de la Fase 0 y sus flujos críticos (dic 2026)

**Contexto.** Los jugadores de osu! de nivel medio (1.000 a 6.000 pp) se estancan porque no saben
qué jugar: eligen mapas por encima de su nivel, el "robar pp" del top de jugadores cercanos se hace
abriendo perfiles uno por uno, y ninguna herramienta une el diagnóstico de habilidades con una lista
de mapas para entrenar la debilidad dentro del propio estilo. La visión completa está en el
[PDD](PDD.md).

**Decisión.**

- **Qué es.** Una web de código abierto que lee el perfil público de un jugador de osu! (standard)
  y le recomienda mapas en tres listas: "Para tu estilo" (DT o nomod, estrellas, BPM y duración
  donde rinde), "Para pulir" (la habilidad vecina que le falta, un poco por debajo de su techo) y
  "Robar pp" (mapas del top de jugadores cercanos en su país). Cada mapa lleva la dificultad exacta,
  los mods y un pp de referencia, y se excluyen los que el jugador ya jugó. No modifica ni automatiza
  el juego.
- **Alcance de la Fase 0, un prototipo con datos reales.** El perfil del jugador y las listas "Para
  tu estilo", "Robar pp" y una primera "Para pulir" con una regla simple de aim/speed, con descarga
  por un comando de Bun que se copia desde la lista. **Sin base de datos** (no se crean tablas; las
  de la plantilla quedan como están) **y sin login para ver perfiles**: las páginas de perfil son
  públicas. Se construye en cuatro PRs: arranque y cliente de la API, perfil, listas, y descarga con
  "Para pulir".
- **Flujos críticos, cada uno con su E2E** (llegan con las pantallas, en los PR 2 a 4):
  1. Escribir un usuario y ver su perfil.
  2. Ver las listas con dificultad, mods y pp de referencia.
  3. Copiar el comando de descarga de una lista.
- **Datos: la API oficial de osu! v2** con una aplicación OAuth y el flujo _client credentials_
  (scope `public`), cuyas credenciales son `OSU_CLIENT_ID` y `OSU_CLIENT_SECRET`, obligatorias en
  `src/lib/env.ts`. El cliente vive en `src/features/osu-api`, en TypeScript puro y sin React, para
  que lo usen igual la app y los scripts de Bun. Guarda el token en memoria hasta un minuto antes de
  que venza, valida con Zod solo los campos que usa y reintenta tres veces ante un 429 (espera
  `Retry-After`, o 1, 2 y 4 s).
- **`x-api-version: 20220705`** en toda petición. Es la versión que fija el formato actual del
  objeto Score (`pp`, `accuracy`, `mods` como objetos con `acronym`, `ended_at`); sin el header la
  API asume la versión 0 y responde el formato viejo. La única versión posterior que lista la
  documentación, `20240529`, solo cambia `GET /rooms` y la propia documentación la marca como
  temporal.
- Textos de la interfaz en español (es-CO); código e identificadores en inglés.

**Consecuencia.** La Fase 0 no guarda nada: cada perfil se pide a la API, que pide no pasar de unas
60 peticiones por minuto, así que la caché y el seguimiento entre sesiones se deciden en la Fase 1
con un ADR nuevo. Postgres local se publica en el puerto 5434 (`docker-compose.yml`, proyecto
`osu-path`). El CI lleva valores de relleno para las variables de osu!, porque ningún paso llama a la
API real; `bun run osu:check <usuario>` es la prueba manual de las credenciales.

## 034 · Migraciones sin atarse a una plataforma; reemplaza en parte a 010 (nov 2026)

**Contexto.** 010 migraba dentro del build cuando `VERCEL_ENV=production`, que solo existe en
Vercel. Los proyectos pueden ir a Azure Container Apps, Fly o detrás de Cloudflare, donde la imagen
se construye sin acceso a la base y las migraciones corren en un paso de release.
**Decisión.**

- `scripts/migrate.ts` (`bun run db:deploy`) corre `prisma migrate deploy` por `DIRECT_URL`, o por
  `DATABASE_URL` si no hay otra, y se niega si esa URL es el pooler (puerto 6543 o
  `pgbouncer=true`). Es la forma de migrar en cualquier plataforma con un paso de release.
- `scripts/build.sh` migra antes de `next build` solo con `MIGRATE_ON_BUILD=true`, para una
  plataforma que solo construye (Vercel), puesta solo en su ambiente de producción. Ya no mira
  `VERCEL_ENV`.
- De 010 sigue lo demás: en local y en CI el build no toca una base, un preview que comparte base
  nunca migra, y una migración tiene que ser compatible con la versión anterior del código.

**Consecuencia.** Cada proyecto decide, según su plataforma, cuál de los dos caminos usa (README,
"Desplegar"). Un proyecto que ya está en Vercel tiene que agregar `MIGRATE_ON_BUILD=true` en
Production, o deja de migrar.

## 033 · Webhooks verificados con HMAC-SHA256, con un ejemplo cerrado por defecto (nov 2026)

**Contexto.** Meta/WhatsApp, Stripe, GitHub o n8n avisan con un `POST` a una URL pública. Cualquiera
puede llamar esa URL: lo que prueba que el evento viene del emisor es la firma del cuerpo con un
secreto compartido. Comparar la firma con `===` filtra por tiempo cuántos caracteres acertó, y
verificarla después de parsear el JSON firma algo distinto de lo que llegó.
**Decisión.**

- `verifySignature({ secret, header, prefix })` (`src/api/middleware/webhook-signature.ts`):
  HMAC-SHA256 sobre los bytes crudos del cuerpo, antes de que nada los parsee. La comparación es en
  tiempo constante (`timingSafeEqual`), y una firma de otro largo o que no es hex es un "no", sin
  lanzar. Sin firma, o con una que no coincide, responde 401 `invalid_signature`. Un secreto de
  menos de 32 caracteres hace fallar la construcción de la ruta: con uno vacío, cualquiera firmaría.
- El orden: límite por IP (`IP_LIMIT` en `/api/webhooks/*`, como en `/api/v1/*`), firma y
  validación del cuerpo. Así las peticiones falsas también cuentan, los eventos firmados no pasan
  por otro contador, y un evento firmado pero mal formado es un 400.
- `POST /api/webhooks/example` es el ejemplo (header `x-signature-256`, prefijo `sha256=`). Solo
  existe si está `WEBHOOK_EXAMPLE_SECRET` (32 caracteres o más, validada en `env.ts`); sin ella, la
  ruta da 404.
- Responde 202 enseguida, porque el emisor reintenta si no recibe respuesta a tiempo. Lo que tarda
  va en `after()` de `next/server`, como dice el comentario del handler.

**Consecuencia.** Un webhook real copia el ejemplo con el header, el prefijo y el cuerpo de su
emisor, y con su propia variable de secreto. Para Meta: header `x-hub-signature-256`, prefijo
`sha256=`, el App Secret como secreto, y además el `GET` de verificación con `hub.verify_token`.
La firma no protege de un reenvío: los emisores reintentan, así que el handler guarda el id de cada
evento y no procesa dos veces el mismo (cada proyecto, con su tabla). Los emisores que firman también
la hora (Stripe) permiten rechazar eventos viejos; eso se agrega por emisor.

## 032 · Límite de intentos de la API sobre `rate_limits`; IP solo de `TRUSTED_IP_HEADER` (nov 2026)

**Contexto.** El límite de Better Auth (015) solo cubre `/api/auth/*`. La API también necesita un
tope por llamador, que compartan todas las instancias. Además, la plantilla no sabe dónde se va a
hospedar (Azure Container Apps, Cloudflare, Vercel…), y cada plataforma escribe la IP del cliente
en un header distinto. Un header que el cliente puede mandar él mismo, como `x-forwarded-for` sin
un proxy que lo reescriba, deja saltarse cualquier límite por IP.
**Decisión.**

- `rateLimit({ name, max, windowSeconds })` (`src/api/middleware/rate-limit.ts`): ventana fija,
  contada en la tabla `rate_limits` que ya usa Better Auth, con claves `api:<nombre>:<llamador>`
  (`src/lib/rate-limit.ts`). Una sola sentencia `INSERT … ON CONFLICT (key) DO UPDATE …
RETURNING` cuenta y lee el conteo, así que dos peticiones simultáneas no pasan las dos bajo el
  tope (probado con 50 a la vez: conteos 1 a 50). Al pasarlo responde 429 `too_many_requests` en
  Problem Details, con `Retry-After`; para eso `AppError` puede llevar headers.
- Ventanas de hasta 60 segundos. Better Auth borra las filas de la tabla cuyo `lastRequest` es más
  viejo que su ventana más larga (60 s). En las filas de la API, `lastRequest` guarda el inicio de
  la ventana, así que con ventanas de hasta 60 s esa limpieza nunca corta un contador vivo, y además
  borra los viejos. Un tope por hora necesita su propia tabla.
- A quién se cuenta: la API key, o el usuario de una sesión (más sesiones no dan más peticiones),
  cuando ya pasó `requireSession`; si no, la IP leída solo de `TRUSTED_IP_HEADER`, con la misma
  configuración que Better Auth (`src/lib/client-ip.ts`); si no hay esa variable, a nadie. Un header
  que el cliente puede falsificar nunca nombra el contador.
- Dos límites montados: `IP_LIMIT` (600 por minuto por IP) en `/api/v1/*`, antes de revisar
  credenciales, para que una ráfaga de llaves inventadas no llegue a la base; y `CALLER_LIMIT` (300
  por minuto por llave o usuario) dentro de `requireSession`. Una ruta puede sumar uno propio más
  estricto. El límite por llave del plugin (031) se apaga: lo reemplaza este.
- `TRUSTED_IP_HEADER` es obligatoria en producción (`env.ts`). Sin ella, Better Auth no sabría
  distinguir clientes y todo el login compartiría un contador: un solo cliente bloquearía a todos.
- Como el de Better Auth, solo se activa en producción.

**Consecuencia.** En producción, `TRUSTED_IP_HEADER` lleva el header de la plataforma:
`cf-connecting-ip` en Cloudflare, `x-forwarded-for` en Vercel o en Azure Container Apps sin CDN
delante (con una sola entrada; si llegan varias, la IP cuenta como desconocida, y para eso
`trustedProxies` va en `src/lib/client-ip.ts`). Cada petición a `/api/v1` escribe hasta dos filas
de `rate_limits`, más el `lastRequest` de la llave (031). Si un proyecto tiene mucho volumen, cambia
el contador de `src/lib/rate-limit.ts` a Redis y el middleware sigue igual.

## 031 · API keys de Better Auth para los sistemas externos (nov 2026)

**Contexto.** n8n, una integración o el backend de un cliente llaman a la API sin una persona que
inicie sesión. Una cookie de sesión no les sirve, y las cookies traen CSRF cuando las manda un
navegador.
**Decisión.**

- El plugin `@better-auth/api-key` (en la 1.7 salió de `better-auth` a su propio paquete). Cada
  llave pertenece a un usuario y actúa con sus permisos (`can()`): cada sistema tiene su propio
  usuario. Se guarda solo el SHA-256 de la llave, con su prefijo `ak_` y sus primeros caracteres
  para distinguirla. Vence a los 90 días por defecto, con un máximo de 365. Tabla `api_keys`, con
  RLS.
- Sin `enableSessionForAPIKeys`: con esa opción, `getSession()` acepta la llave en cualquier lado,
  también en las páginas y en las Server Actions. Aquí las pantallas siguen solo con cookie, y la
  llave solo la revisa el middleware de la API (`requireSession`, con `auth.api.verifyApiKey`).
- Si llega `x-api-key` (no vacío), es la única credencial que se mira; una llave mala es un 401
  `invalid_api_key`, aunque venga también una cookie válida. `verifyApiKey` responde "inválida"
  ante cualquier error, también si la base está caída: el 401 solo se mantiene si la base responde
  un `SELECT 1`; si no, es un 500 que se registra y va a Sentry.
- Las escrituras con la cookie de sesión pasan por `csrf()` de Hono contra el origen de
  `BETTER_AUTH_URL`. Las que llegan con llave no lo necesitan: otro sitio no puede hacer que el
  navegador agregue el header.
- Los endpoints HTTP del plugin están apagados dos veces: `disabledPaths` con los cinco de hoy, y
  todo `/api/auth/api-key/*` responde 404 en la app de Hono, también los que traiga una versión
  nueva. Las llaves se manejan desde la terminal: `bun run apikey:create`,
  `apikey:list` y `apikey:revoke`, con las mismas opciones del plugin (`src/config/api-keys.ts`).
- El límite por llave del plugin queda en 600 peticiones por minuto (por defecto son 10 al día), y
  pasarlo es un 429.
- `x-api-key` y `apiKey` están en la redacción de pino, y los mensajes de Better Auth pasan por
  pino con solo el nombre y el código de cada error. Sentry no recibe headers (023). Un error nunca
  repite la llave.
- Excepción a la regla 13 (`CLAUDE.md`): `verifyApiKey` actualiza `lastRequest` de la llave en cada
  petición, también en un `GET`, y borra las llaves vencidas. Es contabilidad del plugin, no estado
  del negocio.

**Consecuencia.** Para conectar un sistema: `bun run user:create` para su usuario,
`bun run apikey:create --email … --name …` y la llave en su gestor de secretos. La llave se ve una
sola vez. Una pantalla para que cada usuario gestione sus llaves es trabajo de cada proyecto, y
pasa por volver a encender esos endpoints. `@better-auth/api-key` sube de versión junto con
`better-auth`. Las apps móviles, donde inicia sesión una persona, son otro caso: el plugin `bearer`
o el de Expo, por proyecto.

## 030 · Hono para la API que se consume desde afuera; reemplaza en parte a 020 (nov 2026)

**Contexto.** La plantilla tiene que servir también a proyectos que exponen una API: webhooks
(Meta/WhatsApp), n8n, apps móviles o integraciones de clientes. `route()` (020) envolvía cada
Route Handler por separado: sin documento OpenAPI y sin middleware que se componga (CORS, API keys,
límite de intentos, firmas).
**Decisión.**

- **Server Actions para las pantallas de la app, Hono para lo que se consume desde afuera.** Las
  pantallas leen con loaders `*-data.ts` y escriben con Server Actions (018); ninguna llama a la
  API de Hono.
- Una sola app de Hono, `src/api/app.ts`, montada en `src/app/api/[[...route]]/route.ts`. Corre en
  Node, el runtime por defecto de Next; no hay export `runtime`, porque Cache Components lo
  rechaza.
- Better Auth se sirve desde ella en `/api/auth/*`, con su propio handler. Su límite de intentos
  sigue igual (015): en un build de producción, tres intentos fallidos dan 401 y el cuarto, 429.
- Hono reemplaza a `route()` y `authedRoute()`:
  - `hono/request-id` conserva el `x-request-id` del cliente si es sano (hasta 100 caracteres) o
    genera uno, y lo devuelve en la respuesta;
  - un logger hijo de pino en `c.var.log`, con el `requestId`;
  - `app.onError` traduce con el mismo `toAppError` a Problem Details y reporta los 5xx a Sentry;
    también traduce los errores de Hono (JSON mal formado, cuerpo de más de 1 MB);
  - `app.notFound` responde 404 en Problem Details.
- Validación con `@hono/zod-openapi` (`createRoute`), que valida con Zod 4 y escribe el documento
  OpenAPI con los mismos esquemas. El validador de Hono no recibe el idioma por cada parse, así que
  su hook traduce al español los mensajes por defecto de Zod (`inSpanish`); los mensajes propios del
  esquema quedan como están.
- De 020 siguen `AppError`, `toAppError` y la respuesta única en Problem Details.

**Consecuencia.** Un endpoint nuevo es un `createRoute()` con su handler en un router
(`newRouter()`), montado en `src/api/app.ts`. Los endpoints de un feature van en
`features/<feature>/api.ts`. Ningún Route Handler vive fuera del catch-all.
**Estándar v2.1.** El estándar no nombra una capa de API: agregar Hono y la regla de Server Actions
para las pantallas y Hono para los consumidores externos.

## 029 · `CLAUDE.md` con las reglas para escribir y revisar código (nov 2026)

**Contexto.** El estándar pide versionar las instrucciones para asistentes. El `CLAUDE.md` de
GymPlate ya resumía el estándar en reglas numeradas y en un procedimiento de revisión, pero estaba
mezclado con su dominio y con una sección de transición.
**Decisión.** `CLAUDE.md` es el de GymPlate recortado a lo genérico: comandos, dónde va cada cosa,
cómo revisar un PR, 36 reglas ajustadas a estas decisiones y el formato de la revisión. Empieza con
`@AGENTS.md`, que escribe `next dev` y apunta a la documentación de la versión instalada de Next.
El contexto personal o de la máquina va en `CLAUDE.local.md`, que git ignora.
**Consecuencia.** Una sesión nueva arranca con las reglas del proyecto. Una regla que cambia se
cambia aquí y en `docs/decisions.md`, en el mismo PR.

## 028 · Estructura por features, sin dominio en la plantilla (nov 2026)

**Contexto.** El estándar organiza el código por feature, con capas que no se mezclan. GymPlate
trae el patrón `features/<x>/rules.ts` con su prueba al lado. Una plantilla que trae dominio se
llena de decisiones que nadie validó para el proyecto nuevo.
**Decisión.** `src/features/<feature>/` con `rules.ts` + `rules.test.ts`, `schema.ts`,
`<feature>-data.ts`, `actions.ts` y `components/`. Los ejemplos son la infraestructura misma: `auth`
(rutas públicas, callback seguro, contraseña mínima), `dashboard` (un loader) y `settings` (el
tema). `src/config/` guarda rutas, navegación, permisos (un solo rol y ninguna acción) y el nombre
del sitio (`site.ts`). No hay seeds, marca ni datos de ningún proyecto.
**Consecuencia.** El primer feature del proyecto sigue el mismo molde que los ejemplos. Los roles y
los permisos los define cada proyecto en `src/config/permissions.ts`, con una prueba por rol.

## 027 · Dependabot semanal con siete días de espera (nov 2026)

**Contexto.** El estándar pide actualizaciones semanales que pasen por el pipeline, nunca a mano, y
una espera antes de instalar versiones recién publicadas (Shai-Hulud, septiembre de 2025).
**Decisión.** `.github/dependabot.yml` (de GymPlate): los lunes a las 8:00 de Bogotá, con
`cooldown` de 7 días, igual que `minimumReleaseAge` en `bunfig.toml`. Minors y patches vienen
agrupados; cada major viene en su propio PR. Las majors que estas decisiones retienen a propósito
(ESLint 10, TypeScript 7, Prisma 8, `@types/node` fuera de la LTS) se ignoran: entran con su ADR. Las
acciones de GitHub se actualizan agrupadas, fijadas por SHA.
**Consecuencia.** Cada actualización es un PR que corre el CI completo, E2E incluido.

## 026 · Headers de seguridad fijos y CSP con nonce en `proxy.ts` (nov 2026)

**Contexto.** El estándar fija los headers de OWASP y un CSP por proyecto, con nonce generado en
`proxy.ts` y `frame-ancestors 'none'`. GymPlate ya lo resolvió y dejó dos lecciones. La primera: Zod
prueba si puede compilar con `new Function` la primera vez que parsea un objeto, y el CSP lo
reporta como violación en cada carga. La segunda: una violación nueva pasa inadvertida si ninguna
prueba la busca.
**Decisión.** Los headers fijos van en `next.config.ts`, para que cubran también `/api` y los
assets: HSTS sin `preload`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`,
COOP y `X-Robots-Tag: noindex`. El CSP va en `src/proxy.ts`, con un nonce nuevo por petición:
`strict-dynamic`, sin `eval` salvo en `next dev`, y `connect-src` abierto al origen de Sentry solo
si hay DSN. El layout raíz pasa el nonce a next-themes. `src/lib/zod-jitless.ts` se importa primero
en el navegador. `tests/fixtures/csp-guard.ts` (de GymPlate) hace fallar cualquier prueba E2E que
viole la política, y ESLint obliga a las specs a importar `test` desde ahí.
**Consecuencia.** Todas las páginas se renderizan por petición, que es lo que exige un nonce. Un
tercero nuevo (captcha, analítica, CDN) entra agregando su origen en
`src/lib/content-security-policy.ts`, y el E2E falla hasta que se agregue. Antes de publicar, los
headers se verifican con Mozilla Observatory.

## 025 · Playwright con un solo smoke test: login → dashboard (nov 2026)

**Contexto.** El estándar pide definir los flujos críticos al arrancar y probarlos de punta a punta.
En la plantilla, el único flujo es entrar.
**Decisión.** `tests/e2e/smoke.spec.ts`: una página privada sin sesión manda al login; con
credenciales buenas se llega al dashboard con su sidebar. El usuario de prueba lo crea
`tests/fixtures/global-setup.ts` con el mismo `bun run user:create`. En CI corre contra el build de
producción y el Postgres de servicio; en local, contra `next dev` y el Postgres de Docker.
**Consecuencia.** Cada proyecto lista sus flujos críticos en su primer ADR y suma una prueba por
flujo. El smoke test también cubre en CI el límite de intentos, que solo se activa en producción.

## 024 · CI en GitHub Actions con Postgres de servicio; Lefthook en local (nov 2026)

**Contexto.** El estándar pide que el pipeline falle si fallan lint, typecheck, formato, pruebas,
build, el escaneo de secretos o la auditoría, y que no haya merge en rojo. GymPlate trae el escaneo
con gitleaks y la auditoría con lista de excepciones justificadas. trk corre sus pruebas contra un
Postgres de servicio.
**Decisión.** `.github/workflows/ci.yml` corre en cada PR, con un solo job `checks` y un Postgres
17 desechable. Los pasos:

- gitleaks (binario oficial verificado por checksum);
- `bun run audit` (`scripts/audit.sh`, que respeta `.github/audit-ignore.txt`);
- lint, typecheck, `format:check`, pruebas y build;
- `prisma migrate deploy` y `db:check-rls`, que falla si una tabla queda sin RLS.

Las acciones van fijadas por SHA y los permisos son mínimos (`contents: read`). `main` exige el
check en verde. Lefthook formatea y revisa los archivos en stage antes de cada commit.
**Consecuencia.** Cada paso es un script de `package.json`, así que un fallo se reproduce en local.
Una entrada en `audit-ignore.txt` necesita la evidencia de que el paquete no llega a producción.
El hook acelera; la barrera es el CI.

## 023 · Sentry conectado pero apagado hasta que exista `SENTRY_DSN` (nov 2026)

**Contexto.** El estándar pide Sentry desde el primer despliegue, sin datos personales y con los
source maps subidos y no publicados. Una plantilla no tiene cuenta de Sentry, y en un proyecto de
cliente la cuenta es del cliente.
**Decisión.** `@sentry/nextjs` queda conectado en todos los puntos:

- `instrumentation.ts`: `init` y `onRequestError`;
- `instrumentation-client.ts`: `init` y las transiciones de ruta;
- `route()`: reporta los 500 que él mismo responde;
- `error.tsx` y `global-error.tsx`: reportan los errores del cliente con `useReportError`.

Solo arranca si existe `SENTRY_DSN`: sin él, cada llamada no hace nada. `next.config.ts` pasa el
DSN al navegador como `NEXT_PUBLIC_SENTRY_DSN` (un DSN es público). Sentry 11 reemplazó
`sendDefaultPii` por `dataCollection`, y sus valores por defecto recogen usuario, cookies, headers
y bodies: `src/config/sentry.ts` los apaga todos. Los source maps se suben solo con
`SENTRY_AUTH_TOKEN` y se borran después.
**Consecuencia.** Encender Sentry es poner `SENTRY_DSN` (y `SENTRY_ORG`, `SENTRY_PROJECT` y
`SENTRY_AUTH_TOKEN` para los source maps). Solo `env.ts` y `env-public.ts` leen `process.env`, y el
lint lo impone.
**Estándar v2.1.** El estándar lo quiere activo desde el primer despliegue (sección 11); aquí se
activa con una variable.

## 022 · Fechas con zona horaria explícita, de `APP_TIMEZONE` (nov 2026)

**Contexto.** El estándar pide que las fechas viajen en ISO 8601 y que la conversión a la hora local
(por defecto `America/Bogota`) ocurra solo en la presentación. Los helpers de GymPlate usaban un
offset fijo en minutos, lo que deja la zona fija y falla en las zonas con horario de verano.
**Decisión.** `src/lib/dates.ts` trae los helpers genéricos de GymPlate, reescritos sobre `Intl` con
una zona IANA que siempre se pasa explícita. El servidor usa `env.APP_TIMEZONE`, validada en
`env.ts` (por defecto `America/Bogota`), y un Client Component la recibe como prop. Las columnas
`@db.Date` se leen por su día UTC (`calendarDay`). Quedaron fuera los helpers de dominio de
GymPlate (saludo por hora, cronómetro, semana de entrenamiento).
**Consecuencia.** Ninguna función depende de la zona del proceso (Vercel corre en UTC). Un proyecto
en otra zona solo cambia una variable. Una zona por usuario, si algún día hace falta, se pasa en
lugar de `APP_TIMEZONE`.

## 021 · pino con redacción e identificador de correlación (nov 2026)

**Contexto.** El estándar prohíbe `console` y pide logs JSON con redacción de credenciales y datos
personales, y un `x-request-id` en cada log y en cada respuesta de error. GymPlate todavía usa
`console`.
**Decisión.** `src/lib/logger.ts` con pino: nivel `info` en producción, `debug` en desarrollo y
`silent` en pruebas. Redacta contraseñas, tokens, `authorization`, cookies, correos, teléfonos y
documentos en cualquier nivel del objeto. `route()` crea un logger hijo por petición con su
`requestId`. Ante un 500 se registra solo el tipo del error (`name`, `code`), como hacía
`api-errors.ts` en GymPlate: el texto de un error de la base puede traer los argumentos de la
consulta.
**Consecuencia.** Un error se encuentra en los logs por el `requestId` que recibió el cliente. Next
deja pino fuera del bundle por defecto.

## 020 · `route()` con `AppError` y Problem Details como respuesta de error única (nov 2026)

**Contexto.** En trk, `route()` envolvía cada Route Handler y traducía cualquier error a una sola
forma de respuesta. El estándar pide que esa forma sea Problem Details (RFC 9457), con el
identificador de correlación.
**Decisión.** `src/lib/route.ts` trae `route()` y `authedRoute()` (que responde 401 sin sesión, porque
el proxy no cubre `/api`). Lo que el handler lance se traduce en `src/lib/api-errors.ts`:

- un `AppError` sale con su estado y su `code`;
- un `ZodError` es un 400 con los mensajes de cada campo en `errors`;
- un P2002 de Prisma es un 409;
- cualquier otra cosa es un 500 que no filtra nada.

El cuerpo es `application/problem+json`, con `type`, `title`, `status`, `detail`, `code` y
`requestId`. `src/lib/validation.ts` (de GymPlate) valida el body, los search params y los
formularios con los mensajes de Zod en español.
**Consecuencia.** Un Route Handler nuevo es `export const GET = route(async (ctx) => …)`, y ningún
handler arma una respuesta de error a mano. `/api/health` (liveness) y `/api/v1/me` son los
ejemplos.

## 019 · Shell privado con sidebar propio y estados de error en cada nivel (nov 2026)

**Contexto.** El bloque `sidebar` de shadcn son unas 700 líneas y trae `useEffect` dentro de
`components/ui`, lo que rompería la regla de efectos. En trk quedaron faltando `error.tsx`,
`global-error.tsx` y `not-found.tsx`.
**Decisión.** `AppShell` (`src/components/layouts/`) es un sidebar hecho con tokens: lateral en
tablet y escritorio, barra superior en el teléfono. Los enlaces salen de `src/config/navigation.ts`,
y cerrar sesión lo compone el layout privado, que también exige la sesión. `error.tsx`,
`global-error.tsx` y `not-found.tsx` muestran qué pasó y qué hacer; un error del servidor muestra su
`digest` como código, nunca su mensaje.
**Consecuencia.** Una sección nueva es una entrada en `NAVIGATION` y una carpeta en
`src/app/(private)/`. `global-error.tsx` sigue el tema del sistema, porque reemplaza al layout raíz.

## 018 · Server Components con loaders `*-data.ts` y Server Actions, sin TanStack Query (nov 2026)

**Contexto.** Los proyectos que arrancan de la plantilla son apps con un solo consumidor: su propia
interfaz. GymPlate carga datos con loaders `*-data.ts` en el servidor.
**Decisión.** La carga ocurre en Server Components, a través de un loader
`src/features/<x>/<x>-data.ts` con `server-only` que verifica la sesión y devuelve solo los campos
que la vista muestra. Las escrituras son Server Actions (`actions.ts`). No hay TanStack Query.
**Consecuencia.** El estado del servidor no vive en el cliente ni en un store. Si una vista necesita
datos que cambian sin recargar (polling, tiempo real), entra TanStack Query por ADR.
**Estándar v2.1.** Reemplaza TanStack Query en cliente y `queries.ts` (secciones 3, 6 y 7).

## 017 · Vitest para lógica pura y rutas (nov 2026)

**Contexto.** El estándar pide probar primero las reglas de negocio, con la prueba al lado del
archivo. GymPlate ya corre Vitest 5.
**Decisión.** Vitest 5 en entorno `node`, con los alias de `tsconfig`. Las pruebas viven junto a su
archivo (`rules.ts` → `rules.test.ts`) y cubren lógica pura y Route Handlers. Las de punta a punta
son de Playwright.
**Consecuencia.** Una prueba de Vitest no levanta Next ni una base. Lo que necesite Postgres se
prueba con Playwright o con una suite aparte cuando aparezca el primer repositorio.
**Estándar v2.1.** El estándar dice Vitest 4 (sección 3).

## 016 · `proxy.ts` como filtro grueso (nov 2026)

**Contexto.** Next.js 16 reemplazó `middleware.ts` por `proxy.ts`. El estándar recuerda
CVE-2025-29927: una app que solo verifica en el middleware queda expuesta si alguien se lo salta.
**Decisión.** `src/proxy.ts` solo revisa que exista la cookie de sesión y manda al login, con
`callbackUrl`, a quien no la tiene. Todo es privado salvo `PUBLIC_PATHS` (`src/config/routes.ts`).
La verificación de verdad la hacen `requireSession()` en el layout privado y cada loader, Server
Action y Route Handler.
**Consecuencia.** Una página nueva queda protegida por defecto. `safeCallbackPath` cierra el open
redirect: solo acepta rutas de la propia app.

## 015 · Better Auth con email y contraseña, registro cerrado (nov 2026)

**Contexto.** El estándar fija Better Auth con el adaptador de Prisma. Los proyectos arrancan con
pocos usuarios, que se crean a mano. Better Auth solo aplica su límite de intentos a las peticiones
que pasan por su handler (`/api/auth/*`): una Server Action que llama a `auth.api.signInEmail` se
lo salta.
**Decisión.** Email y contraseña (mínimo 12 caracteres), en una cookie HttpOnly y SameSite=Lax.
El registro está cerrado salvo `AUTH_SIGNUP_ENABLED=true`, y `bun run user:create` crea usuarios
desde la terminal con el mismo hash de Better Auth. El formulario de login envía con el cliente de
Better Auth a su endpoint, que limita a 3 intentos cada 10 segundos por IP. Los contadores se
guardan en la base (`rate_limits`) para que los compartan todas las instancias. Cerrar sesión es
una Server Action que borra la sesión en el servidor.
**Consecuencia.** El login no es una Server Action, a diferencia del resto de las escrituras. El
mismo esquema de Zod valida el formulario en el navegador. El límite solo se activa en producción.
**Estándar v2.1.** El estándar pide React Hook Form + Zod en formularios (sección 7). El login es
un formulario de dos campos validado con el esquema del feature; RHF entra con el primer
formulario que lo necesite.

## 014 · Tema claro y oscuro con next-themes (nov 2026)

**Contexto.** La interfaz tiene que respetar el tema del sistema y dejar que la persona elija otro,
sin que la página parpadee al cargar.
**Decisión.** `next-themes` pone la clase `.dark` en `<html>` antes de hidratar, con `system` por
defecto. Cada token tiene su valor en `:root` y en `.dark`. El script que inyecta acepta el nonce
del Content-Security-Policy.
**Consecuencia.** Un componente no sabe en qué tema está: usa tokens. La preferencia queda en el
navegador (`localStorage`), no en la base.

## 013 · shadcn (Radix, preset Nova) encima de los tokens (nov 2026)

**Contexto.** El estándar fija shadcn/ui con Radix y lucide. La versión actual del CLI importa
`cn` de un paquete nuevo (`cn` 0.5) y se instala a sí mismo como dependencia de producción, con
Babel, ts-morph y un servidor MCP adentro.
**Decisión.** shadcn con Radix y el preset Nova (lucide y Geist). Los átomos viven en
`src/components/ui/`. `cn()` está en `src/lib/utils.ts`, con `clsx` y `tailwind-merge` (las
librerías probadas), y ESLint rechaza `import … from 'cn'`. El CLI `shadcn` y `tw-animate-css` son
dependencias de desarrollo: solo aportan CSS que se compila en el build.
**Consecuencia.** Después de `bunx shadcn@latest add <componente>`, `bun run lint --fix` ordena los
imports y el lint señala el `cn` que haya que cambiar.

## 012 · Tailwind 4 CSS-first con tokens semánticos (nov 2026)

**Contexto.** El estándar pide definir los tokens en un solo lugar con `@theme` y no escribir
valores sueltos en los componentes. Una regla así se olvida si no la impone una herramienta.
**Decisión.** Tailwind 4 sin archivo de configuración: `src/app/globals.css` define los tokens
semánticos (`background`, `foreground`, `primary`, `muted`…) en `:root` y `.dark`, y los expone con
`@theme inline`. ESLint rechaza en `src/` la paleta de Tailwind (`bg-red-500`, `text-white`), los
colores arbitrarios (`bg-[#fff]`, `text-[oklch(…)]`) y los hex sueltos. `docs/DESIGN.md` es la
plantilla del sistema de diseño, con el formato de trk.
**Consecuencia.** Cambiar la identidad de un proyecto es cambiar `globals.css`. Un color nuevo es un
token nuevo con su valor claro y oscuro.

## 011 · Zod 4 y `src/lib/env.ts` que valida el entorno al arrancar (nov 2026)

**Contexto.** El estándar pide validar con una sola herramienta las entradas, las respuestas
externas y las variables de entorno, y que la app falle al iniciar si falta una variable, no a
mitad de una petición.
**Decisión.** Zod 4. `src/lib/env.ts` es el único lector de `process.env` en `src/`, con
`server-only`. Valida todo al importarse, y el error nombra cada variable que falló sin mostrar su
valor. `.env.example` documenta cada variable en una línea.
**Consecuencia.** Una variable nueva se agrega en tres lugares a la vez: el esquema de `env.ts`,
`.env.example` y, si hace falta en producción, la guarda de `scripts/build.sh`.

## 010 · `prisma migrate deploy` solo en el build de producción (nov 2026)

**Contexto.** En Vercel, los previews pueden compartir base de datos con producción o entre ellos:
migrar en un preview aplicaría la migración de un PR sin mergear a una base real.
**Decisión.** `scripts/build.sh` corre `prisma migrate deploy` solo con `VERCEL_ENV=production`.
Antes de migrar revisa que existan `DATABASE_URL` y `DIRECT_URL`, y se niega a migrar si
`DIRECT_URL` apunta al pooler (puerto 6543 o `pgbouncer=true`).
**Consecuencia.** En local y en CI el build nunca toca una base. Una migración tiene que ser
compatible con la versión anterior del código, porque entra justo antes de publicar la nueva.

## 009 · Primera migración con RLS activado y sin políticas (nov 2026)

**Contexto.** Supabase publica las tablas de `public` por su API REST, y la anon key es
semipública. La app no usa esa API: todo pasa por Prisma, conectado con el rol dueño de las tablas,
que no está sujeto a RLS.
**Decisión.** La migración `init` activa RLS sin políticas en todas las tablas y les quita a `anon`
y `authenticated` todos los privilegios, también los de las tablas futuras. Los roles se revisan
antes de tocarlos, así que la migración también corre en el Postgres local y en el de CI.
**Consecuencia.** Por la API de Supabase no sale ninguna fila. Toda tabla nueva activa RLS en su
propia migración, y el CI falla si alguna queda sin él.

## 008 · Postgres 17 en Docker para local y pruebas, Supabase en producción (nov 2026)

**Contexto.** El estándar fija Postgres con Supabase como proveedor. Las pruebas tienen que correr
contra un Postgres real y desechable, sin depender de una cuenta.
**Decisión.** `docker-compose.yml` con Postgres 17, la misma versión mayor de Supabase y del
servicio de CI. En producción, `DATABASE_URL` es el pooler de Supabase (modo transacción) y
`DIRECT_URL` la conexión directa, que solo usan las migraciones (`prisma.config.ts`).
**Consecuencia.** `bun run db:up` es lo único que hace falta para tener base en local. Cada
ambiente tiene su propia base.

## 007 · Prisma 7 con `@prisma/adapter-pg` (nov 2026)

**Contexto.** El estándar fija Prisma 7 con el generador `prisma-client`. GymPlate ya corre así en
producción, con un singleton por proceso.
**Decisión.** Prisma 7, el generador `prisma-client` con salida en `src/generated/prisma` (ignorada
por git, la regenera el `postinstall`) y el adaptador `pg`. `src/lib/prisma.ts` es el único
cliente, con `server-only`. `prisma-errors.ts` lee los códigos P2002 y P2003 sin importar el
runtime. En npm, el tag `latest` de `prisma` ya apunta a la 8 RC: las dependencias se fijan en
`^7`.
**Consecuencia.** Prisma 8 entra por ADR después de su versión final. Los postinstall de `prisma` y
`@prisma/engines` quedan bloqueados, y el CLI baja su motor de migraciones la primera vez que lo
usa.

## 006 · Un solo `docs/decisions.md` (nov 2026)

**Contexto.** El estándar pide `docs/adr/` con un archivo numerado por decisión. En trk, un solo
archivo con decisiones cortas se leyó y se mantuvo mejor.
**Decisión.** Las decisiones viven en este archivo, con el formato de trk.
**Consecuencia.** Una decisión es una búsqueda en un archivo. Si el archivo crece demasiado, se
parte por año.
**Estándar v2.1.** Reemplaza `docs/adr/` (secciones 6 y 16).

## 005 · Conventional Commits, PRs de menos de 400 líneas y merge commit (nov 2026)

**Contexto.** El historial tiene que contar qué entró y en qué PR, y cada PR se tiene que poder
revisar en una sentada.
**Decisión.** Commits y títulos de PR con Conventional Commits en inglés. Menos de 400 líneas por
PR sin contar lockfiles ni código generado. Merge commit al integrar: el repositorio tiene squash
y rebase desactivados. Las ramas mergeadas no se borran solas: se limpian a mano cada cierto
tiempo.
**Consecuencia.** Cada commit de la rama queda en el historial, así que los commits de la rama
también cuentan: un mensaje por cambio con sentido, no «wip».
**Estándar v2.1.** Reemplaza el squash a `main` (sección 14).

## 004 · ESLint 9 con las reglas de arquitectura de GymPlate, y Prettier (nov 2026)

**Contexto.** El estándar dice que lo que una herramienta puede imponer no se redacta como regla en
prosa. GymPlate ya impone sus reglas de arquitectura con ESLint, sin excepciones.
**Decisión.** `eslint.config.mjs` trae las reglas de Next.js y las del estándar:

- `useEffect` solo en `src/hooks/`;
- `export default` solo donde Next.js lo exige;
- sin barrels ni `../` entre módulos;
- un feature no importa de otro;
- sin `any` ni `console`;
- promesas manejadas, con lint que usa tipos;
- accesibilidad (`jsx-a11y`) y orden de imports.

Prettier formatea con la configuración del estándar (comillas simples, 100 columnas). ESLint se
queda en la 9 aunque ya salió la 10: `eslint-config-next` 16 se publica y se prueba contra la 9.
**Consecuencia.** El estilo no se discute en revisión. Una regla nueva entra a la configuración, no
a un documento. El paso a ESLint 10 queda para cuando `eslint-config-next` lo soporte.

## 003 · TypeScript 6 estricto con `noUncheckedIndexedAccess` (nov 2026)

**Contexto.** El estándar exige `strict` y `noUncheckedIndexedAccess`. trk sumó
`noImplicitOverride` y `verbatimModuleSyntax`, que hacen explícitos los `override` y los imports de
tipos. TypeScript 7, el compilador reescrito en Go, ya salió, pero el lint con tipos todavía
depende de la API de TypeScript 6.
**Decisión.** TypeScript 6 con las opciones de trk. `typecheck` corre `next typegen` antes de
`tsc`, para que también revise que páginas y layouts exporten lo que Next espera.
**Consecuencia.** Un índice de arreglo o de registro es `T | undefined` y se estrecha. El salto a
TypeScript 7 se hace con su propio ADR cuando `typescript-eslint` lo soporte.

## 002 · Bun como gestor y ejecutor; Node 24 LTS en producción (nov 2026)

**Contexto.** El estándar fija Bun en local, CI y despliegue, y Node LTS como runtime. GymPlate
fijó Bun 1.3; trk y esta máquina ya están en Bun 1.4.
**Decisión.** Bun 1.4.4 fijado en `.bun-version` y Node 24 en `.nvmrc` y en `engines`.
`bunfig.toml` espera siete días antes de instalar una versión nueva, y `trustedDependencies` empieza
vacío: los scripts de instalación de las dependencias no corren.
**Consecuencia.** `bun run` respeta el `#!/usr/bin/env node` de cada herramienta, así que Next,
ESLint y Vitest corren sobre Node. Toda adición a `trustedDependencies` se justifica en su PR.

## 001 · Next.js 16 con App Router y React 19, una sola app (nov 2026)

**Contexto.** La plantilla arranca proyectos propios y de clientes con una sola interfaz web y su
backend. El estándar reserva el monorepo para tres o más apps que comparten dominio.
**Decisión.** Una sola app de Next.js 16 (App Router, `proxy.ts`) con React 19, sin monorepo.
**Consecuencia.** Front y servidor salen en un solo despliegue. Si un proyecto crece a varias apps,
la división se decide en su propio ADR.
