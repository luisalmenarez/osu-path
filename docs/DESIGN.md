---
name: osu!path
description: 'Oscura, con brillo y profundidad, como la pantalla de un juego de ritmo: vidrio, glow, grano y el rosado y el cian de osu!.'
version: 'Diseño aprobado, diciembre de 2026'
colors:
  # Los valores viven en src/app/globals.css (:root es el claro, .dark el oscuro).
  background: 'Fondo de la página'
  foreground: 'Texto principal'
  card: 'Superficie de los tiles y las tarjetas'
  muted: 'Segunda superficie: cifras, pistas de las barras, chips'
  muted-foreground: 'Texto suave y metadatos'
  primary: 'Rosado: la acción principal, el pp y la pestaña elegida'
  highlight: 'Cian: el segundo acento (speed, precisión, estrellas con mods)'
  border: 'Líneas y bordes'
  ring: 'Foco visible (cian)'
fonts:
  heading: 'Fredoka 500, 600 y 700 (next/font/google): títulos y cifras'
  sans: 'Nunito 400, 600, 700 y 800 (next/font/google): texto'
radius: '24px los tiles, 28px la carta del jugador, 18px las cifras, 999px los pills'
---

# Sistema de diseño: osu!path

## Archivos de referencia

- `docs/design/mockups/`: los mockups aprobados (inicio, jugador oscuro y claro, carta). Se suben tal
  cual llegaron y Prettier no los toca.
- `src/app/globals.css`: los tokens, con su valor claro y oscuro, y las utilidades `tile`,
  `gradient-border`, `glass`, `text-gradient`, `bg-brand` y `bg-brand-bar`.
- La carta como imagen (`/u/[usuario]/carta.png` y la Open Graph) usa los tokens del tema oscuro
  copiados en `src/features/profile/card/palette.ts`, que una prueba mantiene iguales.
- `docs/design/capturas/`: capturas locales de comparación (fuera de git), con
  `bun scripts/capture-design.ts`.

## Colores

| Token                 | Claro                                        | Oscuro                                  | Rol                                       |
| --------------------- | -------------------------------------------- | --------------------------------------- | ----------------------------------------- |
| `background`          | `#F5F2FA`                                    | `#0C0A14`                               | Fondo                                     |
| `card`                | `#FFFFFF`                                    | `#15121F`                               | Tiles y tarjetas                          |
| `muted`               | `#F2EEF8`                                    | `#1E1A2C`                               | Segunda superficie                        |
| `glass`               | `rgba(255,255,255,.72)`                      | `rgba(21,18,31,.62)`                    | Pestañas, chips y paneles, sin desenfoque |
| `header`              | `rgba(255,255,255,.97)`                      | `rgba(21,18,31,.97)`                    | Encabezado, casi opaco                    |
| `border`              | `rgba(40,24,70,.1)`                          | `rgba(255,255,255,.08)`                 | Líneas                                    |
| `foreground`          | `#1B1726`                                    | `#F5F2FB`                               | Texto                                     |
| `muted-foreground`    | `#5E5872`                                    | `#ABA4C0`                               | Texto suave                               |
| `primary`             | `#D6246F`                                    | `#FF5EA8`                               | Rosado                                    |
| `primary-foreground`  | `#FFFFFF`                                    | `#1A0B14`                               | Texto sobre rosado                        |
| `highlight`           | `#0B708B`                                    | `#3DD6F5`                               | Cian                                      |
| `gradient-mid`        | `#7B3FD0`                                    | `#A98BFF`                               | Violeta del medio del texto degradado     |
| `grade-gold`          | `#8A5A00`                                    | `#FFCF5C`                               | Rango SS y S                              |
| `grade-silver`        | `#5A6272`                                    | `#D9DEE8`                               | Rango SS y S con HD (plateado)            |
| `grade-a` … `grade-d` | `#0F7440` `#1D5CA3` `#6B3CC0` `#B3202B`      | `#5FE3A1` `#7CC2FF` `#C9A8FF` `#FF8F8F` | Rangos A, B, C y D                        |
| `grade-ink`           | `#FFFFFF`                                    | `#140F1F`                               | Letras de la insignia de rango rellena    |
| `glow-primary`        | `rgba(214,36,111,.28)`                       | `rgba(255,94,168,.5)`                   | Glow rosado                               |
| `glow-highlight`      | `rgba(14,124,153,.22)`                       | `rgba(61,214,245,.35)`                  | Glow cian                                 |
| `ambient-primary`     | `rgba(255,94,168,.18)`                       | `rgba(255,94,168,.2)`                   | Luz de ambiente rosada                    |
| `ambient-highlight`   | `rgba(61,214,245,.16)`                       | `rgba(61,214,245,.13)`                  | Luz de ambiente cian                      |
| `grain`               | `.011`                                       | `.022`                                  | Opacidad del grano (PNG en mosaico)       |
| `art`, `art-ink`      | `#120F1C`, `#FFFFFF`                         | igual                                   | Arte de un mapa sin portada               |
| `scrim`, `scrim-line` | `rgba(12,10,20,.6)`, `rgba(255,255,255,.14)` | igual                                   | Chips y degradado sobre la portada        |

**Reglas:** el rosado es la acción y el pp; el cian, el segundo acento. El arte de las portadas es
oscuro en los dos temas, como las portadas que reemplaza. Ningún color va suelto en un componente:
ESLint lo rechaza.

## Rendimiento

- **El sitio no usa `backdrop-filter`.** En un Mac con monitores por un dock DisplayLink, el
  desenfoque del encabezado hacía parpadear el scroll en Brave, y `?fx=noblur` lo quitaba
  (osu!path 029). El encabezado es casi opaco (token `header`, 97 % de la superficie del tema) con
  su borde inferior sutil. A esa opacidad, el texto que pasa por debajo queda a 1,07:1 del fondo,
  sin leerse, y el del encabezado pasa AA en los dos temas (el suave, 7,2:1 en oscuro y 6,4:1 en
  claro, en el peor caso). Las demás superficies de vidrio son semitransparentes (`glass`). Una
  prueba (`tests/e2e/repaint.spec.ts`) falla si algún elemento vuelve a desenfocar.
- Las luces de ambiente y el grano son el fondo del `body` (`--bg-lights` y `--bg-grain` en
  `globals.css`), sin capas fijas que cubran la pantalla.
- El glow del hover va en un `::after` quieto que cambia de opacidad, nunca en un `box-shadow`
  animado. Las sombras grandes no van en cajas que se mueven.
- Una animación infinita va sobre una caja HTML, no sobre un elemento SVG (osu!path 027).

Detalle y medición en `docs/decisions.md`, osu!path 028 y 029.

### Depurar efectos con `?fx=`

Para buscar qué efecto parpadea en un equipo, el parámetro `?fx=` apaga efectos sueltos,
combinables con comas (`?fx=nograin,noanim`). Solo pone clases `fx-*` en `<html>` antes de
pintar (`src/lib/debug-fx.ts`); sin el parámetro no cambia nada y no se guarda entre páginas.

| Opción      | Apaga                                          |
| ----------- | ---------------------------------------------- |
| `nograin`   | El grano del fondo                             |
| `noambient` | Las luces de ambiente                          |
| `nosticky`  | El encabezado pegado arriba                    |
| `noanim`    | Todas las animaciones y transiciones           |
| `no3d`      | El tilt 3D y el brillo de la carta del jugador |
| `none`      | Todo lo anterior                               |

Ejemplo: <https://osu-path.vercel.app/u/AlmeisZ?fx=noanim>. `noblur` ya no existe: no queda
desenfoque que apagar, y se ignora como cualquier opción desconocida.

## Comparación

En `/comparar/[a]/[b]` el primer jugador es rosado y el segundo cian en todo: borde y glow
de su carta, polígono del radar, barras de los rangos y valores. Las cartas se enfrentan (la del
segundo en espejo desde `md`) con un medallón "vs" en `bg-brand` y el anillo de aproximación del
logo. La diferencia de cada eje lleva una flecha en el color de quien tiene más. Sin tokens nuevos.

## Catálogo de mapas (`/mapas`)

Sin mockup; sale de las mismas piezas (osu!path 024):

- El título con la palabra clave en `text-gradient` y el conteo de sets en una píldora de vidrio,
  como el inicio. "Para mi nivel" es un `gradient-border` con glow rosado.
- Los filtros, en un tile fijo a la izquierda en escritorio y plegados en el celular. Las opciones
  son píldoras: rosado la elegida, `muted` las demás. El orden es un control segmentado de vidrio.
- La cuadrícula usa la `MapCard` de las listas, con "En N tops" como chip.
- La página de un mapa abre con la portada ancha bajo un degradado de `art` a `scrim`, con el
  título en `art-ink` en los dos temas. Abajo van las dificultades como píldoras de mods con
  estrellas en cian, un radar de cuatro ejes con el estilo del radar del jugador y los tops en
  filas `muted` con el pp en rosado.

## Navegación

Sin mockup; sale de las mismas piezas (osu!path 026):

- **Migas de pan:** texto de 14 px en `muted-foreground`, con chevrones suaves y la página actual
  en `foreground`, arriba del contenido. En el celular quedan como "‹ nivel anterior".
- **Pestañas del jugador:** el control segmentado de vidrio del orden del catálogo, con la actual
  en rosado y glow.
- **"Mi perfil":** en el encabezado, el avatar en un anillo `bg-brand`, junto al nombre en una
  píldora `muted`, con borde rosado al abrir. El menú es un panel opaco `popover` (el vidrio dejaba
  leer lo de atrás), con íconos rosados y la salida en `muted-foreground` bajo una línea.
- **"Este soy yo" / "Eres tú":** píldora con borde cian, en el lugar donde estaba el link a
  cercanos.
- **Links externos** (osu!, los mirrors de descarga): van con `NewTabLink`
  (`components/shared`). Abren en una pestaña nueva con `rel="noopener noreferrer"` y avisan a
  los lectores de pantalla "(se abre en una pestaña nueva)". Llevan el ícono `ExternalLink` donde
  son un botón o un texto suelto, pero no en las filas de mejores plays, que son la fila entera.
  Los links internos abren en la misma pestaña. `tests/e2e/external-links.spec.ts` lo revisa.

Sin tokens nuevos.

## Recientes (`/u/[usuario]/recientes`)

Sin mockup; sale de las mismas piezas (osu!path 030):

- **Tu sesión:** un tile con cuatro cifras en recuadros `muted`, la etiqueta en mayúsculas
  pequeñas y el número en Fredoka rosado; dos por fila en el celular.
- **Para repetir:** tarjetas `tile` con la portada arriba (y el rango encima), título, dificultad,
  mods y la frase del porqué en cian. Una, dos o tres columnas según el ancho.
- **Plays recientes:** las filas de "Tus mejores plays" sin el puesto. La F usa el color de la D.
  Las fallidas dicen "Falló al N %" junto a la hora, y las que entraron al top llevan "Entró a tu
  top" en cian bajo el pp.
- **Pestañas del jugador:** en el celular bajan a 13 px y 8 px de relleno; desde `sm` quedan como
  antes. Con cinco (llega Progreso, osu!path 032), a 390 px la última asoma y la fila se desplaza
  de lado dentro de su píldora, sin desbordar la página. Con seis (llega Práctica, osu!path 033),
  en el celular pasan a dos filas (14 px, 12 px de relleno, esquinas de 24 px).

## Progreso

Sin mockup; sale de las mismas piezas (osu!path 032):

- **Cifras:** cuatro tiles en fila desde 1001 px (dos desde 640 px y una en el celular), con el
  título en versalitas suaves, el pp ganado en rosado de 30 px y los puestos en texto suave. Sin
  dos días de pp, los puestos van en cian como cifra principal. La racha va en cian.
- **Filtros:** encima de las dos gráficas, el rango y el puesto como controles segmentados de
  vidrio, iguales a las pestañas del jugador.
- **Gráficas:** un tile por medida, con el valor de hoy arriba a la derecha (pp en rosado con
  glow, puesto en cian). Trazo de 2,5 px con un degradado del mismo color al 28 % hacia
  transparente, rejilla en `border` y números en `muted-foreground` con cifras tabulares. Los
  puntos llevan un aro de `card` de 2 px. La meta es una línea discontinua en `foreground` al
  55 %, con su etiqueta en una píldora `muted`. Al pasar el mouse o con el teclado, una línea
  vertical y una lectura en `popover`.
- **"Esta semana"** en el Resumen: un tile bajo, a lo ancho, con el ícono de tendencia en un
  círculo `muted` y "Ver progreso" en rosado.

Sin tokens nuevos.

## Práctica

Sin mockup; sale de las mismas piezas (osu!path 033):

- **"Practicar":** píldora de 44 px con el ícono de marcador, sobre la portada como "Descargar"
  (`scrim`); guardado, se rellena en rosado y dice "En práctica" (`aria-pressed`). En la página
  del mapa toma el tamaño de "Descargar". Sin "mi perfil", abre debajo un aviso `popover` con
  "Este soy yo".
- **Lista:** conteo por estado en chips (por jugar en `muted`, jugando con borde `highlight` (cian), dominado
  en rosado), y una fila `card` por mapa: portada que se desvanece a la derecha, título y
  artista, dificultad y mods en cian, el estado como `select` en píldora del mismo color que su
  chip, y quitar (X, 44 px). En el celular la portada se va y el estado baja debajo del título.

Sin tokens nuevos.

## Movimiento

Entrada escalonada (`animate-rise`), barras que se llenan (`animate-fill`), radar que crece
(`animate-grow`), anillo de aproximación del logo (`animate-approach`), flotación de la vista previa
(`animate-float`) y tilt 3D solo en la carta del jugador. Todo se apaga con
`prefers-reduced-motion`; el tilt además solo responde al mouse.
