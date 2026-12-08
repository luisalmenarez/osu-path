@AGENTS.md

Este archivo resume el Estándar de Desarrollo Frontend y Backend v2.1 aplicado a este proyecto. El
documento completo no está en el repositorio: para escribir y revisar código, la referencia es este
archivo junto con `docs/decisions.md`, donde están las decisiones del proyecto y dónde se aparta
del estándar. Lo que una herramienta puede imponer ya lo imponen ESLint, Prettier y el CI; aquí va
lo demás.

## El proyecto: osu!path

Web de código abierto que lee el perfil público de un jugador de osu! y le recomienda mapas "Para
tu estilo" (DT o nomod), "Para pulir" y "Robar pp" (de jugadores cercanos en su país). Alcance y
flujos críticos de la Fase 0: `docs/decisions.md` (osu!path 001); estado: `docs/ESTADO.md`. La API
de osu! se usa solo por `src/lib/osu-api` (sin React); sus credenciales nunca se imprimen. En la
Fase 0 no hay tablas nuevas ni login para ver perfiles. Los features leen de osu! en `load-*.ts`,
que reciben la API (`OsuApi`): la web les pasa la de `src/lib/osu-api/server.ts`, con caché, y los
scripts de Bun el cliente simple.

## Comandos

- `bun run dev`: la app en <http://localhost:3000>. No necesita base de datos: `DATABASE_URL` es
  opcional (`docs/decisions.md`, osu!path 015).
- `bun run lint`, `bun run typecheck`, `bun run format:check`, `bun run test`,
  `bun run test:e2e`: lo mismo que corre el CI.
- `bun run db:migrate`: crea y aplica una migración en local. `bun run db:check-rls`: revisa que
  toda tabla tenga RLS.
- `bun run osu:calls <usuario>`, `osu:reference` y `osu:snapshot`: medir un perfil en frío
  (`--snapshot`: la foto diaria del cron), recalcular la tabla del siguiente paso y regenerar el
  snapshot del modo mock. `bun run progress:seed <usuario>` imprime la semilla del historial como
  migración.

## Dónde va cada cosa

- `src/features/<feature>/`:
  - `rules.ts` + `rules.test.ts`: reglas puras;
  - `schema.ts`: Zod;
  - `<feature>-data.ts`: loaders, `server-only`;
  - `actions.ts`: Server Actions;
  - `components/`.
- `src/api/`: la API de Hono (`app.ts`, `router.ts`, `middleware/`, `routes/`); hoy solo
  `/api/health`. Los endpoints de un feature van en `features/<feature>/api.ts` y se montan en
  `app.ts`. El sitio no tiene usuarios ni sesiones: todo es público (osu!path 015).
- `src/app/(site)/[lang]/`: el sitio público (buscador y jugador) por idioma; el español sin
  prefijo (el proxy lo reescribe a `/es`) y el inglés en `/en` (`docs/decisions.md`, osu!path 014).
- `src/lib/i18n/`: idiomas y diccionarios `es` y `en`. Todo texto visible del sitio sale de ahí:
  las reglas devuelven una clave con sus valores (`messages.ts`), y la interfaz arma el texto con
  el diccionario y `formatFor(locale)` de `src/lib/format.ts`.
- `src/lib/`: infraestructura compartida (`env`, `prisma`, `api-errors`, `validation`, `logger`,
  `dates`, `format`, `osu-api`, `i18n`).
- `src/config/`: rutas, nombre del sitio y Sentry.
- `src/components/ui/` (shadcn), `shared/` (dos o más features) y `layouts/`.
- `src/hooks/`: todo `useEffect` vive aquí.

## Cómo revisar un PR

Esta sección aplica cuando revisas un PR, sea con una acción de GitHub o con una mención.

### Postura

Parte de que el PR tiene bugs y búscalos hasta encontrarlos o descartarlos con evidencia. El código
lo escribió otra sesión; tu trabajo es la segunda mirada antes del merge. Tres preguntas guían la
revisión:

1. **¿Funciona?** Con datos reales, casos borde y fallas de red o de base de datos, no solo el
   camino feliz.
2. **¿Va a seguir funcionando?** Que escale con más usuarios y más datos, y que el próximo cambio
   no lo rompa.
3. **¿Se entiende?** Que quien lo toque dentro de seis meses sepa qué hace y por qué.

Asumir que hay bugs no autoriza a inventarlos. Cada hallazgo se confirma leyendo el código, y si no
se puede confirmar, no se publica.

### Procedimiento

1. Lee la descripción del PR y el diff completo, y compáralos: un cambio que la descripción no
   menciona, o algo que promete y el diff no hace, es una señal.
2. Abre cada archivo modificado entero, no solo las líneas del diff, y busca quién llama a las
   funciones que cambiaron. Un bug suele estar en la interacción entre lo nuevo y lo existente.
3. Recorre la lista de búsqueda de bugs y después las reglas.
4. Busca lo que el PR no tuvo en cuenta: pruebas que faltan, casos borde, la vista en el celular,
   una migración, la documentación o un llamador que no se actualizó.
5. Si dudas de una API de Next.js, consúltala en `node_modules/next/dist/docs/` antes de opinar:
   esta versión cambia APIs que conoces.

### Lista de búsqueda de bugs

- **Datos:** `null`, `undefined`, listas vacías, un solo elemento, duplicados, strings vacíos,
  números en 0 o negativos, textos donde se esperan números.
- **Fechas:** la zona sale de `APP_TIMEZONE` y se pasa explícita (`src/lib/dates.ts`). Revisa
  cortes de día y de semana, instantes guardados en UTC y mostrados como locales, columnas
  `@db.Date` leídas como instantes, y comparaciones entre `Date` y strings.
- **Concurrencia:** doble clic, dos pestañas, peticiones que llegan desordenadas, estado viejo
  después de un `await`.
- **Errores:** promesas sin `await` ni `catch`, errores tragados en silencio, `try` que oculta la
  causa, respuestas de error que filtran detalles internos.
- **Autorización:** un ID que llega del cliente y se usa sin verificar que el recurso pertenece al
  usuario (IDOR). La sesión y el permiso se verifican en el servidor, no en `src/proxy.ts` ni en la
  interfaz.
- **Base de datos:** consultas dentro de un ciclo (N+1), `await` secuenciales que podrían ir en
  `Promise.all`, escrituras en varias tablas sin transacción, tablas nuevas sin RLS, migraciones
  que rompen datos existentes.
- **Servidor y cliente:** código de servidor importado desde un Client Component, secretos o datos
  de más enviados al cliente, diferencias de hidratación por `window`, `Date.now()` o
  `Math.random()` durante el render, funciones (iconos, callbacks) pasadas como props a un Client
  Component.
- **Serverless:** trabajo después de la respuesta sin `after()`, estado guardado en variables de
  módulo, timeouts de la plataforma.
- **Seguridad del navegador:** un script, estilo u origen nuevo que el Content-Security-Policy
  (`src/lib/content-security-policy.ts`) no permite.
- **Interfaz:** estados de carga, vacío y error; el layout en celular, tablet y escritorio; textos
  en es-CO.

## Reglas

### Seguridad y datos

1. Las pantallas de la app leen con loaders `*-data.ts` y escriben con Server Actions. La API de
   Hono (`src/api/`) es solo para lo que se consume desde afuera: webhooks, n8n, apps móviles e
   integraciones; ninguna pantalla la llama. El sitio no tiene sesiones ni datos de usuarios
   (osu!path 015): si algún día los tiene, toda Server Action, endpoint y loader verifica sesión,
   permiso y propiedad del recurso antes de ejecutar cualquier lógica, y el proxy no es la barrera.
2. Toda entrada del cliente (formularios, params, search params, body) se valida con Zod en el
   servidor: `parseFormData` en las Server Actions y los esquemas de `createRoute()` en la API.
   También las respuestas de servicios externos, antes de entrar
   al dominio.
3. Las Server Actions, los loaders y los endpoints devuelven objetos mínimos, nunca el registro completo de
   Prisma.
4. Solo `src/lib/env.ts` (servidor) y `src/lib/env-public.ts` (navegador) leen `process.env`. Solo
   los loaders, las Server Actions, los endpoints de la API y `src/lib/` importan el cliente de base de datos, con
   `import 'server-only'`.
5. Ningún secreto, token ni dato personal aparece en el código, en los logs ni en los mensajes de
   error. El cliente recibe un mensaje útil, nunca un error interno ni una traza.
6. Todo endpoint vive en la app de Hono (`src/api/app.ts`), declarado con `createRoute()` en un
   router de `newRouter()`; el único Route Handler es `src/app/api/[[...route]]/route.ts`, salvo
   los archivos de una página, como la carta en PNG y su imagen Open Graph (`docs/decisions.md`,
   osu!path 010). Los errores salen como Problem Details (RFC 9457) con el `requestId`, desde `app.onError`: un
   handler lanza un `AppError`, nunca arma una respuesta de error a mano.
   Las descripciones y ejemplos del documento OpenAPI (`/api/openapi.json`) van con `.meta()` de
   Zod en el mismo esquema que valida, y cada error documentado usa `problem()`
   (`src/api/openapi.ts`).
7. Los archivos subidos se validan por contenido y tamaño, se guardan en un bucket privado y se
   sirven con URL firmada.
8. Solo los valores públicos llevan el prefijo `NEXT_PUBLIC_`. Ningún endpoint público devuelve
   datos personales de terceros.
9. Una dependencia nueva se justifica en el PR: mantenimiento, descargas y si ejecuta scripts de
   instalación. Toda adición a `trustedDependencies` se justifica en el PR, y toda entrada nueva en
   `.github/audit-ignore.txt` es de un paquete que no llega a producción y trae la evidencia. Un
   solo lockfile (`bun.lock`).

### Arquitectura

10. Las reglas de negocio viven solo en `features/<feature>/rules.ts`, como funciones puras. Un
    componente no calcula topes, impuestos ni fechas de vencimiento.
11. Un feature no importa de otro feature. Lo compartido va en `components/shared/`, `lib/` o
    `config/`, o se compone en `app/`.
12. No se crean barrel files (`index.ts` que reexporta).
13. Ningún efecto secundario ocurre durante el render ni en una petición `GET`.

### React

14. `useEffect` solo existe dentro de un hook en `hooks/`, con dependencias completas, limpieza y
    un comentario que explica qué sistema externo sincroniza. Antes de escribirlo se descartan:
    estado derivado, event handler, data fetching en el servidor, `key` y `useSyncExternalStore`.
15. Una acción del usuario (enviar, guardar, borrar) se ejecuta en su event handler, nunca en un
    efecto que reacciona a un cambio de estado.
16. Nunca `fetch` dentro de un efecto: la carga va en Server Components con un loader
    `<feature>-data.ts`, y la escritura en Server Actions (`docs/decisions.md`, 018).
17. Lo que se puede calcular a partir de props o estado se calcula durante el render; no se guarda
    en estado.
18. Un Client Component recibe solo los campos que muestra. `'use client'` va lo más abajo posible
    en el árbol.
19. Las listas usan una `key` estable y única, nunca el índice.

### TypeScript, estilos e idioma

20. Sin `any`: lo desconocido es `unknown` y se estrecha. Los tipos se infieren del esquema
    (`z.infer`); no se mantienen interfaces paralelas que lo repitan.
21. Identificadores, archivos, comentarios del código, commits y títulos de PR en inglés. En
    español van los textos de interfaz (es-CO), la descripción del PR y los comentarios de la
    revisión. Un nombre no mezcla idiomas (`nombreOwner`, `fechaStart`).
22. Export nombrado en componentes; `export default` solo donde Next.js lo exige. Imports con `@/`
    entre módulos; relativos solo entre archivos hermanos.
23. Los colores salen de los tokens de `src/app/globals.css`; un color nuevo es un token nuevo, con
    su valor claro y oscuro, y una fila en `docs/DESIGN.md`.

### Datos

24. Los valores monetarios usan `Decimal`; nunca `number` de punto flotante para cálculos.
25. Las operaciones que escriben en dos o más tablas usan `prisma.$transaction` con timeout
    explícito. Las lecturas quedan fuera.
26. Una migración ya aplicada nunca se edita. Toda tabla nueva activa RLS en su migración. Si un
    cambio de esquema rompería datos existentes, la migración incluye el `UPDATE` de derivación
    antes del `ALTER`, y sigue siendo compatible con la versión anterior del código.

### Pruebas

27. Toda regla de negocio nueva o modificada tiene prueba en el `rules.test.ts` del feature.
28. Si vuelven los permisos, cada uno tiene una prueba por rol, incluida la propiedad del recurso.
29. Todo `fix:` de un bug deja una prueba de regresión que falla sin el arreglo.
30. Las specs E2E importan `test` de `tests/fixtures/csp-guard.ts`, y todo flujo crítico tiene la
    suya.

### Accesibilidad

31. Todo control interactivo se alcanza con teclado, con foco visible y etiqueta asociada. Área
    táctil mínima de 24×24 px, y de 44×44 px en los controles principales de pantallas móviles. Los
    errores de formulario se anuncian con `aria-describedby` o `role="alert"`.
32. Las animaciones usan solo `transform` y `opacity` y respetan `prefers-reduced-motion`.

### PR y documentación

33. Un PR entrega una funcionalidad completa, con unas 800 líneas de código como referencia, sin
    contar pruebas, fixtures, documentación, lockfiles ni código generado. Si pasa mucho de eso, se
    avisa antes de abrirlo y se sugiere cómo dividirlo (`docs/decisions.md`, osu!path 004).
34. Un componente de más de ~200 líneas o un hook de más de ~300 es una señal: pregunta si hay un
    subcomponente o un hook adentro. No es un rechazo.
35. Un cambio de comportamiento actualiza la documentación en el mismo PR (README,
    `docs/decisions.md`, `docs/DESIGN.md` o `.env.example`).
36. El título del PR sigue Conventional Commits (`fix(auth): keep the callback path after login`) y
    la descripción completa `.github/pull_request_template.md`. Se integra con merge commit, nunca
    squash.

## Qué no comentar

- Formato y estilo que impone ESLint o Prettier.
- Lo que ya verifica el CI (`.github/workflows/ci.yml`): secretos, auditoría, lint, typecheck,
  formato, pruebas, RLS, build y E2E. Si falla, se ve en el check del PR.
- Problemas que ya existían antes del PR, salvo que el cambio los dispare, los empeore o dependa de
  ellos.
- Preferencias personales que no están en este archivo ni en `docs/decisions.md`.

## Formato de la revisión

- Comentarios en español, directos y sin elogios.
- Cada hallazgo es un comentario en línea, con su propio hilo, y lleva:
  - la severidad al inicio;
  - la regla incumplida o el bug;
  - un escenario concreto de falla (qué entrada o situación produce qué resultado incorrecto);
  - la corrección concreta.
- Severidades: **[Bloqueante]** para seguridad, pérdida de datos o un bug; **[Importante]** para el
  incumplimiento de una regla o un riesgo real de mantenimiento; **[Sugerencia]** para una mejora o
  algo que el PR no tuvo en cuenta.
- El resumen final dice cuántos hallazgos hay por severidad, si el PR se puede mergear y qué
  revisaste. Si no encontraste nada, nombra los riesgos que verificaste y descartaste. No inventes
  sugerencias para llenar el resumen.
