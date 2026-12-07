# boilerplate

Plantilla personal para arrancar proyectos en Next.js. Es el Estándar de Desarrollo Frontend y
Backend v2.1 convertido en código: el lint y el CI lo hacen cumplir desde el primer commit.

Trae login con email y contraseña, un dashboard vacío con sidebar (Inicio, Ajustes y Cerrar
sesión), todo protegido, y la infraestructura que todo proyecto necesita el primer día. No trae
dominio: el primer feature es el del proyecto.

| Capa           | Decisión                                                                   |
| -------------- | -------------------------------------------------------------------------- |
| Framework      | Next.js 16 (App Router, `proxy.ts`), React 19, TypeScript 6 estricto       |
| Runtime        | Bun 1.4.4 para instalar y correr scripts; Node 24 LTS en producción        |
| Datos          | Prisma 7 + `@prisma/adapter-pg` sobre Postgres 17 (Docker local, Supabase) |
| Auth           | Better Auth, email y contraseña, registro cerrado por defecto              |
| UI             | Tailwind 4 con tokens semánticos, tema claro/oscuro, shadcn (Radix)        |
| Validación     | Zod 4, también para las variables de entorno (`src/lib/env.ts`)            |
| Lectura        | Server Components con loaders `*-data.ts`; Server Actions para escribir    |
| API externa    | Hono con `@hono/zod-openapi`; errores en Problem Details (RFC 9457)        |
| Observabilidad | pino con redacción; Sentry conectado y apagado sin `SENTRY_DSN`            |
| Pruebas        | Vitest para lógica y rutas; Playwright con un smoke test y guarda de CSP   |
| Seguridad      | Headers de OWASP, CSP con nonce, RLS en todas las tablas                   |

Cada decisión, con su motivo y dónde se aparta del estándar, está en
[`docs/decisions.md`](docs/decisions.md).

## Arrancar un proyecto nuevo desde la plantilla

### 1. Crear el repositorio

```sh
gh repo create <usuario>/<proyecto> --private --template luisalmenarez/boilerplate --clone
cd <proyecto>
```

Desde GitHub también sirve: **Use this template → Create a new repository**.

### 2. Configurar el repositorio en GitHub

Las reglas y la configuración de merge no se copian con la plantilla:

```sh
# Solo merge commit; las ramas mergeadas no se borran solas.
gh api -X PATCH repos/<usuario>/<proyecto> \
  -F allow_merge_commit=true -F allow_squash_merge=false -F allow_rebase_merge=false \
  -F delete_branch_on_merge=false

# main: solo por PR, con el check `checks` en verde, sin force-push ni borrado.
gh api -X POST repos/<usuario>/<proyecto>/rulesets --input .github/rulesets/main.json
```

Dependabot queda activo con `.github/dependabot.yml`. El CI escanea secretos con gitleaks en cada
PR. La protección de push de GitHub (**Settings → Advanced Security → Push protection**) también
la pide el estándar, pero en repos privados de cuenta personal requiere GitHub Secret Protection:
actívala cuando el plan lo permita (en un repo de organización con ese plan, o en uno público).

### 3. Ponerle nombre

- `src/config/site.ts`: nombre y descripción (título de la pestaña y del sidebar).
- `package.json`: `name`.
- Este README.
- `docs/DESIGN.md`: cuando el proyecto defina su identidad visual. Los colores se cambian en
  `src/app/globals.css`.

### 4. Levantarlo en local

Requisitos: [Bun](https://bun.sh) 1.4.4 (`.bun-version`), Node 24 (`.nvmrc`) y Docker.

```sh
bun install                      # también genera el cliente de Prisma
bunx lefthook install            # formatea y revisa los archivos en cada commit
cp .env.example .env             # y completa BETTER_AUTH_SECRET: openssl rand -base64 32
bun run db:up                    # Postgres 17 en Docker
bun run db:migrate               # aplica las migraciones
bun run user:create --email tu@correo.com --name "Tu nombre"
bun run dev                      # http://localhost:3000
```

Entra con ese usuario: llegas al dashboard. El registro está cerrado. Para abrirlo, pon
`AUTH_SIGNUP_ENABLED=true` (cada variable está explicada en `.env.example`).

### 5. Escribir el primer ADR del proyecto

En `docs/decisions.md`, arriba de todo: qué es el proyecto, qué cambia de la plantilla y **la lista
de flujos críticos**, que son los que reciben una prueba E2E.

### 6. Desplegar

La app es un servidor Node 24 (`next start`): corre en cualquier plataforma que ejecute Node o un
contenedor, como Azure Container Apps, Fly o Vercel, con Cloudflare delante o sin él. Lo que cambia
de una a otra son tres cosas: dónde se ponen las variables, quién corre las migraciones y en qué
header llega la IP del cliente.

1. **La base de datos.** En Supabase, **Connect** da las dos URLs:
   - `DATABASE_URL`: la del pooler en modo transacción (puerto 6543), con `?pgbouncer=true`;
   - `DIRECT_URL`: la conexión directa (puerto 5432), que solo usan las migraciones.

   Con otro Postgres sin pooler, las dos son la misma.

2. **Las variables** de `.env.example`, por ambiente, en el gestor de secretos de la plataforma.
   Cada ambiente lleva su propio `BETTER_AUTH_SECRET`, y `BETTER_AUTH_URL` con su URL pública.
   `TRUSTED_IP_HEADER` es obligatoria en producción y depende de lo que haya delante de la app:

   | Delante de la app                     | `TRUSTED_IP_HEADER` |
   | ------------------------------------- | ------------------- |
   | Cloudflare (proxy)                    | `cf-connecting-ip`  |
   | Azure Front Door                      | `x-azure-clientip`  |
   | Azure Container Apps, sin CDN delante | `x-forwarded-for`   |
   | Fly                                   | `fly-client-ip`     |
   | Vercel                                | `x-forwarded-for`   |

   Solo un header que la plataforma escribe ella misma: uno que mande el cliente deja saltarse los
   límites de intentos (`docs/decisions.md`, 032).

3. **El build:** `bun install --frozen-lockfile && bun run build`. **El arranque:**
   `bun run start` (Next escucha en `PORT`, 3000 por defecto).
4. **Las migraciones**, una vez por versión y antes de que la nueva reciba tráfico:
   - en una plataforma con un paso de release (un job de Azure Container Apps, el
     `release_command` de Fly o un job de deploy en el CI): `bun run db:deploy`;
   - en una plataforma que solo construye (Vercel): `MIGRATE_ON_BUILD=true` solo en el ambiente de
     producción, y el build migra antes de `next build`.

   Las dos rutas pasan por `scripts/migrate.ts`, que se niega a migrar por el pooler. Un ambiente
   de preview que comparte base nunca migra.

5. **El primer usuario**, contra la base de producción:
   `DATABASE_URL=<directa> bun run user:create --email …`.
6. **Sentry:** agrega `SENTRY_DSN` para encenderlo, y `SENTRY_ORG`, `SENTRY_PROJECT` y
   `SENTRY_AUTH_TOKEN` para subir los source maps. En proyectos de cliente, la cuenta es del
   cliente.
7. Antes de publicar, revisa los headers en
   [Mozilla Observatory](https://developer.mozilla.org/en-US/observatory).

La plantilla no trae todavía un `Dockerfile`.

## Scripts

| Script                                            | Qué hace                                                        |
| ------------------------------------------------- | --------------------------------------------------------------- |
| `dev` / `build` / `start`                         | Next; `build` migra solo con `MIGRATE_ON_BUILD=true`            |
| `lint` / `typecheck` / `format:check`             | Lo mismo que el CI                                              |
| `format`                                          | Prettier sobre todo el repo                                     |
| `test` / `test:watch`                             | Vitest                                                          |
| `test:e2e`                                        | Playwright (levanta `next dev` si no está corriendo)            |
| `audit`                                           | `bun audit` de nivel alto, con las excepciones justificadas     |
| `db:up` / `db:down`                               | Postgres en Docker                                              |
| `db:migrate` / `db:reset` / `db:studio`           | Prisma, en local                                                |
| `db:deploy`                                       | Aplica las migraciones pendientes, nunca por el pooler          |
| `db:check-rls`                                    | Falla si una tabla de `public` no tiene RLS                     |
| `user:create`                                     | Crea un usuario, o cambia su contraseña con `--update-password` |
| `apikey:create` / `apikey:list` / `apikey:revoke` | API keys de los sistemas externos (n8n, integraciones)          |

## Estructura

```
src/
  app/
    (public)/login/            # sin sesión
    (private)/                 # con sesión: layout con requireSession() y el sidebar
      dashboard/  settings/
    api/[[...route]]/          # el único Route Handler: le pasa todo a Hono
    error.tsx  global-error.tsx  not-found.tsx
  features/<feature>/          # rules.ts + rules.test.ts, schema.ts, <feature>-data.ts,
                               # actions.ts, components/
  api/                         # Hono: app.ts, router.ts, middleware/, routes/ (health, v1/me);
                               # Better Auth en /api/auth/*
  components/ui/               # átomos de shadcn
  components/shared/           # usados por dos o más features
  components/layouts/          # el shell privado
  config/                      # routes, navigation, permissions, site, sentry
  hooks/                       # todo useEffect vive aquí
  lib/                         # env, prisma, auth, session, api-errors, validation,
                               # logger, dates, content-security-policy
  proxy.ts                     # filtro de sesión + CSP con nonce
prisma/                        # schema.prisma y migraciones (todas con RLS)
scripts/                       # build.sh, migrate.ts, audit.sh, create-user.ts, api-key.ts,
                               # check-rls.ts
tests/e2e/  tests/fixtures/    # Playwright y la guarda de CSP
docs/decisions.md  docs/DESIGN.md
```

## Agregar un feature

1. `src/features/<feature>/rules.ts` con su `rules.test.ts`, y `schema.ts` con Zod.
2. Un loader `<feature>-data.ts` (`server-only`) que verifica la sesión con `requireSession()`, el
   permiso con `can()` y la propiedad del registro, y devuelve solo lo que la vista muestra.
3. Las escrituras en `actions.ts` (`'use server'`), validadas con `parseFormData`.
4. La página en `src/app/(private)/<ruta>/page.tsx` y su entrada en `src/config/navigation.ts`.
5. Si hay tablas nuevas, la migración activa RLS. El CI lo verifica.

Las reglas completas, que también sirven para revisar PRs, están en [`CLAUDE.md`](CLAUDE.md).

## Cómo agregar un endpoint

La regla: **las pantallas de la app usan loaders y Server Actions; la API de Hono es solo para lo
que se consume desde afuera** (webhooks, n8n, apps móviles, integraciones). Si quien llama es una
pantalla de la propia app, no es un endpoint: es un loader o una Server Action (ver "Agregar un
feature").

1. **El router del feature**, en `src/features/<feature>/api.ts`, con `createRoute()`. Los mismos
   esquemas de Zod validan la petición y escriben `/api/openapi.json`:

   ```ts
   import { createRoute } from '@hono/zod-openapi';
   import { z } from 'zod';

   import { requirePermission } from '@/api/middleware/permission';
   import { requireSession } from '@/api/middleware/session';
   import { problem, SESSION_SECURITY } from '@/api/openapi';
   import { newRouter } from '@/api/router';
   import { notFound } from '@/lib/api-errors';

   const getInvoice = createRoute({
     method: 'get',
     path: '/v1/invoices/{id}',
     tags: ['Facturas'],
     summary: 'Una factura del usuario',
     security: SESSION_SECURITY,
     middleware: [requireSession, requirePermission('invoices:read')] as const,
     request: { params: z.object({ id: z.uuid() }) },
     responses: {
       200: {
         description: 'La factura.',
         content: { 'application/json': { schema: InvoiceSchema } },
       },
       404: problem('No existe, o no es del usuario.'),
     },
   });

   export const invoiceRoutes = newRouter().openapi(getInvoice, async (c) => {
     const { id } = c.req.valid('param');
     // La propiedad del registro: el dueño va en el where, nunca se confía en el id del cliente.
     const invoice = await findInvoice({ id, ownerId: c.var.user.id });
     if (!invoice) throw notFound('La factura');
     return c.json(invoice, 200);
   });
   ```

   `findInvoice` vive en el feature y recibe el id del usuario: no lee la sesión, así que la usan
   igual el loader de la página y el endpoint. Los loaders `*-data.ts` no sirven en la API, porque
   leen la sesión de la página con `next/headers`.

2. **Montarlo** en `src/api/app.ts`: `.route('/', invoiceRoutes)`.
3. **Las pruebas**, en `api.test.ts` junto al router, con `app.request()` y sin levantar servidor
   (ver `src/api/routes/me.test.ts`): 401 sin credencial, 403 sin permiso, 404 con el id de otro
   usuario, 400 con datos inválidos y el caso feliz.
4. **El permiso** en `src/config/permissions.ts`, con su prueba por rol.

Lo que ya viene resuelto:

- **Errores:** se lanza un `AppError` (`notFound`, `forbidden`, `conflict`…) y `app.onError` lo
  responde en Problem Details con el `requestId`. Un 5xx se registra y va a Sentry.
- **Validación:** una entrada inválida es un 400 con los mensajes de Zod en español, antes de que
  corra el handler.
- **Autenticación:** `requireSession` acepta la cookie de sesión (con CSRF en las escrituras) o una
  API key en `x-api-key`, y aplica el límite de 300 peticiones por minuto por llamador. Para un
  límite propio más estricto, `rateLimit({ name, max, windowSeconds })` después de
  `requireSession`.
- **CORS:** `/api/v1/*` solo para los orígenes de `CORS_ORIGINS`.
- **Documentación:** las descripciones y ejemplos van con `.meta()` en el esquema; en desarrollo,
  `/api/docs` muestra el resultado.

### Un webhook

Copia `src/api/routes/webhooks-example.ts`: `verifySignature({ secret, header, prefix })` revisa la
firma HMAC-SHA256 del cuerpo crudo antes de parsearlo, y el secreto sale de una variable propia
validada en `env.ts`. Responde 202 enseguida y deja lo que tarda para después (`after()`). Guarda
el id de cada evento para no procesarlo dos veces: los emisores reintentan.

Para Meta/WhatsApp: header `x-hub-signature-256`, prefijo `sha256=` y el App Secret como secreto.
Meta también verifica la URL con un `GET` que trae `hub.mode=subscribe`, `hub.verify_token` y
`hub.challenge`: si el token coincide con el tuyo, se responde el `hub.challenge` como texto.

### Conectar un sistema externo (n8n, una integración)

```sh
bun run user:create --email n8n@tu-dominio.com --name "n8n"
bun run apikey:create --email n8n@tu-dominio.com --name n8n --days 90
```

La llave se muestra una sola vez: va al gestor de secretos del sistema, que la manda en el header
`x-api-key`. `bun run apikey:list` muestra las llaves y su último uso; `bun run apikey:revoke --id`
la revoca.

## Llevar los cambios de la plantilla a un proyecto existente

Un repositorio creado desde la plantilla no comparte historia con ella, así que `git merge` no
sirve. Cada versión de la plantilla tiene un tag (`v0.1.0`, `v0.2.0`…), y el cambio entre dos
versiones se aplica como un parche, en una rama del proyecto:

```sh
git remote add template git@github.com:luisalmenarez/boilerplate.git   # una sola vez
git fetch template --tags
git checkout -b chore/template-v0.2.0
git diff v0.1.0 v0.2.0 -- . ':(exclude)bun.lock' | git apply -3
git status                     # los conflictos quedan marcados, como en un merge
git checkout v0.2.0 -- bun.lock
rm -rf node_modules && bun install
bun run db:migrate             # aplica las migraciones nuevas en local
```

El lockfile se toma entero de la plantilla, y `bun install` le suma las dependencias propias del
proyecto. Si se rehace desde cero, Bun puede resolver `better-auth` y `@better-auth/api-key` a
versiones distintas, y esos dos paquetes van siempre en la misma.

Después de resolver los conflictos (lo del proyecto manda), corren `lint`, `typecheck`, `test` y
`test:e2e`, y el cambio entra en un PR como cualquier otro.

### De v0.1.0 a v0.2.0: la API pasa a Hono

- **Route Handlers propios.** Todo `route.ts` bajo `src/app/api/` que no sea el catch-all pasa a un
  router de Hono (ver "Cómo agregar un endpoint"); la prueba de `src/api/app.test.ts` falla mientras
  quede alguno. Las equivalencias:

  | v0.1.0 (`route()`)                           | v0.2.0 (Hono)                                                         |
  | -------------------------------------------- | --------------------------------------------------------------------- |
  | `export const GET = route(async (ctx) => …)` | `createRoute({ method: 'get', … })` + `newRouter().openapi(route, …)` |
  | `authedRoute(…)`, `ctx.session.user`         | `middleware: [requireSession]`, `c.var.user`                          |
  | `parseJsonBody(request, schema)`             | `request.body` en `createRoute`, y `c.req.valid('json')`              |
  | `parseSearchParams(request, schema)`         | `request.query`, y `c.req.valid('query')`                             |
  | `ctx.params`                                 | `request.params`, y `c.req.valid('param')`                            |
  | `ctx.log`, `ctx.requestId`                   | `c.var.log`, `c.var.requestId`                                        |
  | `Response.json(data)`                        | `c.json(data, 200)`                                                   |

- **Variables nuevas** (`.env.example`): `TRUSTED_IP_HEADER`, obligatoria en producción (sin ella
  la app no arranca); `CORS_ORIGINS`; `WEBHOOK_EXAMPLE_SECRET`; y `MIGRATE_ON_BUILD=true` en
  producción si el proyecto migraba en el build de Vercel. El CI necesita `TRUSTED_IP_HEADER` en su
  `env` (ver `.github/workflows/ci.yml`).
- **Migración nueva:** `add_api_keys` (tabla `api_keys`, con RLS). `bun run db:deploy` la aplica en
  producción.
- **Las pantallas no cambian:** siguen con loaders y Server Actions. Si alguna llamaba a un Route
  Handler propio con `fetch`, pasa a un loader o a una Server Action.
- Las decisiones nuevas son las ADR 030 a 034.
