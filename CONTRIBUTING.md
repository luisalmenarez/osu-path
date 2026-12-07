# Contribuir a osu!path

Gracias por querer ayudar. _English is welcome too: open an issue or a PR in English and we'll
answer in English._

## Antes de empezar

- Para un cambio grande, abre primero un issue y cuéntalo: así no trabajas en algo que no va a
  entrar.
- Corre el sitio en local con tus propias credenciales de osu! (ver el
  [README](README.md#correrlo-en-local)), o con `OSU_API_MOCK=true` si no las tienes.
- Las reglas de código están en [`CLAUDE.md`](CLAUDE.md), y las decisiones del proyecto en
  [`docs/decisions.md`](docs/decisions.md).

## Forma de trabajo

- **Ramas desde `main`**, con un prefijo que diga qué son: `feat/…`, `fix/…`, `chore/…` o
  `docs/…`.
- **Un PR por funcionalidad completa**, de unas 800 líneas de código como referencia, sin contar
  pruebas, fixtures, documentación ni lockfiles. Si sale mucho más grande, propón cómo dividirlo.
- **Conventional Commits** en inglés para los commits y el título del PR:
  `fix(lists): keep the tab after switching language`. La descripción del PR va en español y
  completa la plantilla (`.github/pull_request_template.md`).
- **Merge commit**, nunca squash ni rebase. La rama `main` lo exige, junto con el CI en verde.
- **Decisiones:** si tu cambio decide algo de arquitectura o cambia una regla (un umbral, una
  fuente de datos, una dependencia), agrégalo como ADR en `docs/decisions.md`, arriba, con
  contexto, decisión y consecuencia. Actualiza también `docs/ESTADO.md`.
- **Pruebas:** toda regla nueva lleva su prueba en el `rules.test.ts` de su feature, y todo `fix:`
  lleva una prueba que falle sin el arreglo.

## Antes de abrir el PR

```sh
bun run lint && bun run typecheck && bun run format:check && bun run test && bun run test:e2e
```

Nunca subas `.env` ni credenciales. El CI corre gitleaks en cada PR.
