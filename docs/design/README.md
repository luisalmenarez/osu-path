# Diseño de osu!path

Mockups aprobados en diciembre de 2026. Son la referencia visual para implementar la interfaz.

## mockups/

Cada archivo abre solo en el navegador (las fuentes cargan desde Google Fonts).

| Archivo | Qué muestra |
| --- | --- |
| `inicio.html` | Inicio: buscador, perfiles de ejemplo y "Cómo funciona". Solo está en tema oscuro. |
| `jugador.html` | Página del jugador en tema oscuro: carta, radar, rangos, mejores plays y listas de mapas. |
| `jugador-claro.html` | La misma página en tema claro. |
| `carta.html` | Carta para compartir (1080 × 1350). Se implementa en un PR posterior. |

Son HTML estáticos: los datos son de ejemplo y no tienen la interacción (pestañas, cambio de tema, tilt). Esa lógica se describe en el PR que implementa el diseño.

## Sistema de diseño

- Fuentes: Fredoka (500, 600, 700) para títulos y cifras; Nunito (400, 600, 700, 800) para el texto.
- Colores de acento: rosado `#FF5EA8` y cian `#3DD6F5` en el tema oscuro; `#D6246F` y `#0E7C99` en el claro.
- Tema oscuro por defecto, con tema claro opcional.
- Profundidad: sombras de elevación, glow, vidrio, grano, bordes degradados y tilt 3D solo en la carta del jugador.
- Movimiento: entrada escalonada, barras que se llenan, radar que crece y el anillo de aproximación del logo. Todo se apaga con `prefers-reduced-motion`.

La versión editable de los mockups vive en el canvas de diseño de Claude.
