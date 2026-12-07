---
name: <proyecto>
description: <Una frase: a qué se parece la interfaz y qué sensación busca. Por ejemplo, «Sobria y densa como un panel de administración; nada en pantalla necesita explicación».>
version: '<nombre de la versión>, <fecha>'
colors:
  # Los valores viven en src/app/globals.css (:root y .dark). Aquí va el rol de cada token.
  background: 'Fondo de la página'
  foreground: 'Texto principal'
  card: 'Tarjetas y paneles'
  muted: 'Fondos secundarios'
  muted-foreground: 'Texto secundario y metadatos'
  primary: 'Acción principal: un solo botón primario por vista'
  destructive: 'Acciones que borran o no se pueden deshacer'
  border: 'Bordes y separadores, siempre decorativos'
  ring: 'Foco visible'
  sidebar: 'Fondo del menú lateral'
fonts:
  sans: 'Geist (next/font/google)'
  mono: 'Geist Mono (next/font/google)'
radius: '0.625rem (--radius)'
---

<!--
Plantilla del sistema de diseño, con el formato del DESIGN.md de trk. Un proyecto nuevo la llena
cuando define su identidad y la mantiene al día en el mismo PR que cambia la interfaz. Mientras no
la llene, la interfaz usa los tokens neutros de shadcn (preset Nova) que trae la plantilla.
-->

# Sistema de diseño: <proyecto>

## Por qué esta versión

<Qué problema resuelve la interfaz y qué decisiones la definen. Si reemplaza una versión anterior,
qué no funcionó y qué se cambió.>

Las preguntas que la pantalla principal responde de un vistazo:

1. **<pregunta>** <qué la responde>.
2. **<pregunta>** <qué la responde>.

## Archivos de referencia

- `src/app/globals.css`: los tokens, con su valor claro y oscuro.
- `docs/design/`: maquetas y capturas (escritorio a 1440, tablet a 1024, teléfono a 390).

## Colores

El contraste se mide contra `background`, salvo que se indique otra cosa. Meta: WCAG 2.2 AA.

| Token              | Claro     | Oscuro    | Rol                   | Contraste |
| ------------------ | --------- | --------- | --------------------- | --------- |
| `background`       | `<oklch>` | `<oklch>` | Fondo de la página    | —         |
| `foreground`       | `<oklch>` | `<oklch>` | Texto principal       | `<x:1>`   |
| `muted-foreground` | `<oklch>` | `<oklch>` | Texto secundario      | `<x:1>`   |
| `primary`          | `<oklch>` | `<oklch>` | Acción principal      | `<x:1>`   |
| `destructive`      | `<oklch>` | `<oklch>` | Acciones destructivas | `<x:1>`   |

**Reglas:**

- **Un significado por color.** La selección, la pestaña actual y el hover no toman prestado un
  color de estado.
- **Nunca un color suelto en un componente.** ESLint rechaza la paleta de Tailwind (`bg-red-500`,
  `text-white`) y los valores arbitrarios (`bg-[#fff]`). Un color nuevo es un token nuevo en
  `globals.css`, con su valor claro y oscuro, y una fila en esta tabla.
- **Las píldoras de estado llevan siempre su etiqueta**: el color nunca es la única señal.

## Tipografía

- **Familias:** <Geist en todo; Geist Mono para códigos, horas y cifras en tablas>.
- **Cifras:** tabulares en todo número que se compara.
- **Tamaños:** h1 <px / peso>; títulos de sección <px / peso>; cuerpo <px>; metadatos <px>.

## Layout

- **Escritorio y tablet:** <menú lateral fijo a la izquierda, contenido con ancho máximo>.
- **Teléfono:** <el menú pasa a una barra superior o inferior>. Margen lateral de 16 px y sin
  scroll horizontal.
- **Áreas táctiles:** 24×24 px como mínimo; 44×44 px en los controles principales del teléfono.

## Componentes

<Los componentes propios y cuándo se usa cada uno. Los átomos son los de shadcn en
`src/components/ui/`; aquí solo va lo que el proyecto decide encima de ellos.>

## Movimiento

- Solo `transform` y `opacity`, nunca `width`, `height` ni `margin`.
- Duración <ms> y curva <cubic-bezier>.
- Con `prefers-reduced-motion`, nada se anima (`globals.css`).

## Estados

Toda vista tiene sus estados de carga, vacío y error, con un texto que dice qué pasó y qué hacer.
