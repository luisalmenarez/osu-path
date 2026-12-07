<!--
Título: Conventional Commits en inglés, por ejemplo `fix(auth): keep the callback path after login`.
Descripción: en español. Borra lo que no aplique, pero no dejes una sección vacía.
-->

## Qué cambia

<!-- El cambio en dos o tres frases, como lo notaría quien usa la app. Después, la lista de cambios técnicos. -->

## Por qué

<!-- El problema o la necesidad. Enlaza el issue, el PR anterior o la conversación si existe. -->

## Cómo se probó

- [ ] Pruebas automáticas: <!-- cuáles se agregaron o cambiaron -->
- [ ] Prueba manual: <!-- qué se hizo y con qué datos -->
- [ ] Interfaz revisada en móvil, tablet y escritorio <!-- si no hay interfaz, bórralo -->

## Riesgos y cómo revertir

<!-- Qué se puede romper, a quién afecta, migraciones o datos que cambian, y cómo se deshace si sale mal. -->

## Dónde mirar con más cuidado

<!-- Archivos o decisiones que merecen atención en la revisión, y lo que se descartó a propósito. -->

## Capturas

<!-- Antes y después, si hay interfaz. Si no, bórralo. -->

## Checklist

- [ ] Una funcionalidad completa, con unas 800 líneas de código o menos sin contar pruebas, fixtures, docs, lockfiles ni código generado, o explicado arriba por qué no
- [ ] Dependencias nuevas justificadas: mantenimiento, descargas y si ejecutan scripts de instalación
- [ ] Tablas nuevas con RLS activado
- [ ] Si es un `fix:`, trae una prueba de regresión que falla sin el arreglo
- [ ] Documentación actualizada si cambia el comportamiento (README, `docs/decisions.md`)
