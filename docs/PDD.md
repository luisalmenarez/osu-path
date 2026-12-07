# PDD — osu!path: entrenador de mapas para osu!

Dec 6, 2026 · @Luis Almenarez

## Resumen y visión

osu!path (nombre de trabajo) es una herramienta de código abierto que le dice a un jugador de osu! qué mapas jugar a continuación: unos que encajan con su estilo y otros que entrenan la habilidad vecina que le falta para subir de nivel.

La herramienta lee el perfil público del jugador, deduce su estilo (DT o nomod, aim o speed, BPM y estrellas donde rinde) y propone una ruta de mapas. A diferencia de las herramientas actuales, no se queda en recomendar más de lo mismo: identifica qué patrones (jumps, streams, lectura) frenan al jugador en su propio estilo y le da mapas un poco por debajo de su nivel para pulirlos.

El proyecto nace de un caso real: un jugador de DT que vuelve tras un año, con 3.132 pp y el puesto #970 de Colombia, que pasa de mapa en mapa sin saber qué practicar.

## Problema

Los jugadores de nivel medio se estancan porque no saben qué jugar para mejorar, y elegir mapas a ciegas les cuesta tiempo y motivación.

- **Se agotan los mapas propios.** Quien juega desde hace años ya ha pasado por casi toda su biblioteca, y lo nuevo hay que buscarlo a mano, set por set.
- **Se elige por encima del nivel.** En una sesión real de 18 intentos, 16 fueron mapas de 5★ o más y sólo se pasaron 2. El jugador falla, cambia de mapa y no aprende nada del intento.
- **Las herramientas no conectan diagnóstico y práctica.** Hay sitios que muestran en qué habilidad es débil un jugador y otros que recomiendan mapas parecidos a su top, pero ninguno dice qué mapas entrenan esa debilidad dentro de su propio estilo.
- **El "robar pp" se hace a mano.** Revisar el top de jugadores cercanos para copiar sus mapas funciona, pero exige abrir perfiles uno por uno y adivinar qué dificultad y mods usaron.
- **Un set tiene muchas dificultades.** Al buscar un mapa por nombre aparecen varios sets y varias dificultades, y el jugador no sabe cuál es la que da pp.

## Usuarios objetivo y casos de uso

El usuario principal es el jugador de osu!standard de nivel medio, entre 1.000 y 6.000 pp aproximadamente, que quiere subir en el ranking de su país sin dedicarle horas a buscar mapas.

| Usuario                           | Qué necesita                       | Caso de uso principal                                                                            |
| --------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| Jugador que vuelve tras una pausa | Recuperar su nivel sin frustrarse  | Ver mapas de su estilo un poco por debajo de su techo actual                                     |
| Jugador estancado                 | Saber qué habilidad lo frena       | Ver su perfil de habilidades y una ruta para pulir la más débil                                  |
| Jugador que farmea pp             | Mapas nuevos que den pp a su nivel | "Robar pp": mapas del top de jugadores cercanos en su país, con la dificultad y los mods exactos |
| Jugador que explora               | Variedad sin perder tiempo         | Un listado amplio de mapas nuevos para descargar en lote y probar                                |

El flujo típico: el jugador entra, escribe su usuario, ve su perfil y recibe tres listas (tu estilo, para pulir, para robar pp). Descarga los mapas en lote y vuelve tras unas sesiones para ver su avance.

## Objetivos y no-objetivos

El objetivo es que un jugador pase de "no sé qué jugar" a una lista concreta de mapas en menos de un minuto.

**Objetivos**

1. Construir el perfil de un jugador a partir de su top de scores: estilo, rango de estrellas, BPM, duración y relación aim/speed.
2. Recomendar mapas en tres listas: para su estilo, para pulir una habilidad vecina y para robar pp de jugadores cercanos.
3. Indicar en cada recomendación la dificultad exacta, los mods y una referencia de pp.
4. Permitir la descarga en lote de las recomendaciones.
5. Excluir los mapas que el jugador ya ha jugado.
6. Publicarse como proyecto de código abierto que otros puedan usar y mejorar.

**No-objetivos**

- No modifica el juego ni el cliente de osu!, ni automatiza el juego.
- No sustituye el cálculo oficial de pp ni las estrellas oficiales.
- No cubre taiko, catch ni mania en las primeras versiones.
- No escribe directamente en la base de datos de osu!lazer en la v1.

## Contexto: herramientas existentes

Cada herramienta actual resuelve una parte; ninguna une el diagnóstico de habilidades con una ruta de mapas para entrenar la debilidad dentro del estilo del jugador.

| Herramienta                                                             | Qué hace                                                                                                              | Qué le falta para este caso                           |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| [osu!Skills](https://osuskills.com)                                     | Califica al jugador por habilidades (stamina, streams, aim, precisión, lectura) para mostrar fortalezas y debilidades | No recomienda qué jugar para mejorar                  |
| [OsuHelper](https://github.com/Tyrrrz/OsuHelper)                        | Recomienda mapas con mods sugeridos, con vista previa y descarga                                                      | Recomienda más de lo mismo, sin ruta de entrenamiento |
| [osu! Beatmap Atlas](https://osu.ppy.sh/community/forums/posts/9637979) | Mapa visual de beatmaps; muestra dos caminos de progresión, aim y speed                                               | Es exploración, no recomendación personal             |
| [Collection Manager](https://github.com/Piotrekol/CollectionManager)    | Crea y edita colecciones para osu!stable                                                                              | No trabaja sobre la base de datos de lazer            |
| [BeatmapExporter](https://github.com/kabiiQ/BeatmapExporter)            | Exporta mapas y colecciones desde la base Realm de lazer                                                              | Sólo exporta; no recomienda                           |

El hallazgo de Beatmap Atlas respalda el enfoque: los jugadores progresan por un camino de aim o de speed, así que los mapas se pueden clasificar por la habilidad que exigen.

## Funcionalidades por fase

El MVP se limita a perfil y recomendaciones con datos reales; la descarga, las colecciones y el análisis de patrones llegan después.

| Funcionalidad                                                 | MVP            | v1                    | Futuro          |
| ------------------------------------------------------------- | -------------- | --------------------- | --------------- |
| Buscar un jugador por usuario o ID                            | Sí             | Sí                    | Sí              |
| Perfil: estilo (DT o nomod), estrellas, BPM, duración         | Sí             | Sí                    | Sí              |
| Relación aim/speed por mapa (API en el MVP, rosu-pp en la v1) | Sí             | Sí                    | Sí              |
| Lista "para tu estilo"                                        | Sí             | Sí                    | Sí              |
| Lista "robar pp" desde jugadores cercanos del país            | Sí             | Sí                    | Sí              |
| Lista "para pulir" por habilidad vecina                       | Reglas simples | Detección de patrones | Ruta progresiva |
| Excluir mapas ya jugados                                      | Sí             | Sí                    | Sí              |
| Dificultad, mods y pp de referencia por mapa                  | Sí             | Sí                    | Sí              |
| Descarga en lote (CLI)                                        | Sí             | Sí                    | Sí              |
| Descarga desde la web                                         | —              | Por definir           | Por definir     |
| Detección de patrones en archivos .osu (jumps, streams)       | —              | Sí                    | Sí              |
| Seguimiento del avance entre sesiones                         | —              | Sí                    | Sí              |
| Exportar colecciones (collection.db u .osdb)                  | —              | Sí                    | Sí              |
| Escribir colecciones en lazer                                 | —              | —                     | Por investigar  |
| Varias cuentas o jugadores comparados                         | —              | —                     | Sí              |

## Modelo de habilidades

El modelo tiene tres capas: el perfil del jugador sale de su top de scores, los patrones salen del archivo .osu de cada mapa, y la habilidad vecina sale de cruzar ambos.

**1. Perfil del jugador**

Se calcula con los 100 mejores scores, ponderados como el pp (los primeros pesan más):

- Estilo dominante: proporción de plays con DT/NC, HR, HD o nomod.
- Rango cómodo: estrellas, BPM efectivo (con DT, BPM × 1,5), AR y duración de sus mejores plays.
- Relación aim/speed: qué parte de la dificultad de sus mapas viene del aim y cuál del speed.
- Techo actual: la play de más pp y las estrellas de los mapas que pasa con precisión alta.

**2. Patrones del mapa**

Un archivo .osu tiene la posición y el tiempo de cada nota. Con eso se clasifican tramos del mapa:

| Patrón                           | Cómo se detecta                                      | Habilidad que entrena      |
| -------------------------------- | ---------------------------------------------------- | -------------------------- |
| Jumps                            | Distancia grande entre notas seguidas en poco tiempo | Aim                        |
| Jumps anchos o en ángulo cerrado | Distancia y cambio de dirección entre tres notas     | Aim y control              |
| Streams                          | Varias notas seguidas a 1/4 de tiempo                | Speed y stamina            |
| Bursts                           | Grupos cortos de 3 a 7 notas a 1/4                   | Speed y precisión de dedos |
| Sliders técnicos                 | Sliders rápidos, en curva o con repeticiones         | Lectura y control          |
| Lectura densa                    | Muchas notas visibles a la vez por AR y densidad     | Lectura                    |

**3. Habilidad vecina**

Es el patrón que aparece en los mapas de su estilo y nivel siguiente, y en el que el jugador rinde peor. Por ejemplo, para un jugador de DT con buena precisión, si los mapas de DT de 4–4,3★ base tienen más jumps que los que ya pasa, la habilidad vecina es el aim de jumps. La lista "para pulir" propone mapas con ese patrón concentrado, un poco por debajo de su techo, para entrenarlo y volver a su estilo con más nivel.

En el MVP la habilidad vecina se decide con reglas simples (relación aim/speed y BPM). La detección de patrones en .osu llega en la v1.

## Fuentes de datos e integraciones

La fuente principal es la API oficial de osu! v2 con OAuth; los scripts actuales leen endpoints web sin autenticar, lo cual sirve para uso personal pero no para un proyecto público.

| Fuente                                                            | Para qué se usa                                                                | Estado o nota                                                                                            |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| [API de osu! v2](https://osu.ppy.sh/docs/index.html) (OAuth)      | Perfil, top de scores, mapas más jugados, ranking por país, datos de cada mapa | Requiere registrar una aplicación OAuth; respetar sus límites de uso                                     |
| rosu-pp (versión para JavaScript)                                 | Estrellas con mods, relación aim/speed, simulación de pp                       | Desde la v1; en el MVP basta el endpoint de atributos de la API, que ya trae aim y speed por mapa y mods |
| Archivos .osu                                                     | Posición y tiempo de cada nota para detectar patrones                          | Se obtienen al descargar el mapa                                                                         |
| Mirrors de mapas (catboy.best, nerinyan, osu.direct, beatconnect) | Descarga de .osz sin iniciar sesión                                            | Límite de descargas por IP; en pruebas reales bloquean tras unas 190–350 descargas                       |
| Base de datos de osu!lazer (Realm)                                | Leer la biblioteca local y las colecciones                                     | Leer es posible (lo hace BeatmapExporter); escribir es riesgoso                                          |
| collection.db / .osdb                                             | Exportar colecciones                                                           | Formato de osu!stable y de Collection Manager                                                            |

Aprendizajes de los scripts actuales que se mantienen:

- Registro de mapas descargados aparte de los .osz, porque lazer borra los .osz al importarlos.
- Pausas entre descargas y parada automática cuando los mirrors bloquean, para reanudar más tarde.
- Exclusión de los sets que el jugador ya jugó en todas sus cuentas.

## Experiencia de usuario

El prototipo es una sola página: el jugador escribe su usuario y en segundos ve su perfil y tres listas de mapas.

**Flujo**

1. El jugador escribe su usuario o pega el link de su perfil.
2. La página muestra su perfil: estilo, rango cómodo, techo y relación aim/speed.
3. Debajo aparecen tres pestañas de mapas: "Para tu estilo", "Para pulir" y "Robar pp".
4. Cada mapa muestra portada, nombre, dificultad exacta, mods, estrellas, duración, pp de referencia y el motivo de la recomendación.
5. El jugador marca los que quiere y los descarga en lote, o copia el comando para la CLI.
6. Al volver, la página muestra qué recomendaciones jugó y cómo le fue.

**Pantallas del prototipo**

| Pantalla        | Contenido                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| Inicio          | Campo para el usuario, una frase de qué hace la herramienta                                           |
| Perfil          | Tarjeta del jugador (avatar, pp, rank global y de país), estilo y rangos, indicador aim/speed         |
| Recomendaciones | Pestañas por lista; tarjetas de mapa con filtros por estrellas, duración y mods                       |
| Detalle de mapa | Patrones detectados, quién de los jugadores cercanos lo tiene en su top y con cuántos pp, link al set |

Textos en español (es-CO) en el prototipo; el código y los identificadores en inglés, y más idiomas cuando el proyecto sea público.

## Arquitectura técnica y stack

El proyecto nace del boilerplate personal (template de GitHub): una sola app de Next.js, sin monorepo, donde las páginas web y los scripts de Bun usan los mismos features en TypeScript, así que la lógica de perfil y recomendaciones se escribe una sola vez.

&#91;embedded content: arquitectura · 2 clientes, 1 núcleo, 4 servicios\]

Las páginas son Server Components que leen datos con loaders `*-data.ts`; los features (`src/features/profile`, `recommendations`, `patterns`) son lógica pura que también importan los scripts de Bun, como `bun run maps:download`. En el MVP la dificultad aim/speed sale del endpoint de atributos de la API de osu!; rosu-pp entra en la v1 para patrones y simulación de pp.

| Capa                | Tecnología (del boilerplate)                                                                        | Uso en osu!path                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| App                 | Next.js 16 (App Router, `proxy.ts`) + React 19, TypeScript strict                                   | Páginas públicas de perfil y recomendaciones                            |
| Lectura de datos    | Server Components con loaders `*-data.ts`; Server Actions para escribir; sin TanStack Query         | Perfil por URL (`/u/[usuario]`), renderizado en el servidor             |
| Estilos             | Tailwind 4 con tokens semánticos + shadcn, tema claro/oscuro                                        | Tarjetas de mapa, pestañas, filtros                                     |
| Validación          | Zod 4; `src/lib/env.ts` valida las variables al arrancar                                            | `OSU_CLIENT_ID`, `OSU_CLIENT_SECRET`                                    |
| Datos               | Prisma 7 + Postgres (Docker en local, Supabase en producción)                                       | Sin tablas en la Fase 0; caché y seguimiento desde la Fase 1            |
| Autenticación       | Better Auth, registro cerrado por defecto                                                           | Las páginas de perfil no piden login; login con osu! queda para después |
| Scripts             | Bun (gestor y scripts); Node LTS en producción                                                      | Descarga en lote de mapas                                               |
| Pruebas             | Vitest para lógica pura; Playwright con smoke tests                                                 | Reglas de perfil y de recomendación; E2E de los flujos críticos         |
| Errores y seguridad | Sentry apagado hasta tener DSN; CSP con nonce en `proxy.ts`                                         | Igual que el template                                                   |
| Calidad             | ESLint 9 con reglas de arquitectura (features aislados, `useEffect` sólo en `src/hooks`) + Prettier | Igual que el template                                                   |
| Despliegue          | Vercel                                                                                              | Plan Hobby mientras el proyecto sea gratuito y no comercial             |

Código e identificadores en inglés; textos para el usuario en español (es-CO).

## Forma de trabajo

El proyecto sigue la metodología del boilerplate: el chat de planeación decide qué sigue, una sesión de Claude Code revisa y otra desarrolla, y cada decisión queda escrita en el repo.

**Sesiones**

1. El chat de planeación (con Claude) define cada PR y prepara la instrucción en el momento en que toca.
2. Lucho pega la instrucción en la sesión de desarrollo (un solo Dev activo, para cuidar el límite de uso).
3. El Dev abre el PR y pide revisión a la sesión revisora (Doc), que lo compara con el plan, el CLAUDE.md y `docs/decisions.md`.
4. El Dev mergea con el CI en verde y sin hallazgos bloqueantes, y entrega un resumen corto para pegar en el chat de planeación.

**Reglas de los PRs**

- Hacen sólo lo que dice la instrucción, sin mejoras ni refactors extra.
- Menos de 400 líneas, Conventional Commits y merge commit (nunca squash, rebase ni force-push).
- `docs/ESTADO.md` se actualiza en el PR que cierra cada tarea.
- Una decisión ya mergeada no se edita: se escribe un ADR nuevo en `docs/decisions.md`.
- A Lucho sólo suben las decisiones que cambian lo que ve el jugador, los datos, el alcance o la seguridad.

**Documentos del repo**

| Archivo             | Contenido                                                                              |
| ------------------- | -------------------------------------------------------------------------------------- |
| `CLAUDE.md`         | Reglas del proyecto para las sesiones                                                  |
| `docs/decisions.md` | ADRs; el primero define qué es osu!path, el alcance de la Fase 0 y sus flujos críticos |
| `docs/ESTADO.md`    | Qué funciona, qué está en curso y qué sigue                                            |
| `docs/design/`      | Mockups de referencia de las pantallas                                                 |
| Este PDD            | Visión y alcance; enlazado desde el README                                             |

**Flujos críticos de la Fase 0, cada uno con su E2E**

1. Escribir un usuario y ver su perfil.
2. Ver las listas "Para tu estilo" y "Robar pp" con dificultad, mods y pp de referencia.
3. Copiar el comando de descarga de una lista.

## Riesgos, reglas de osu! y decisiones abiertas

El mayor riesgo es la dependencia de terceros: la API de osu! tiene límites y términos, y los mirrors pueden bloquear o cerrar.

| Riesgo                                     | Impacto                                  | Mitigación                                                                    |
| ------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------------- |
| Límites y términos de la API de osu!       | Bloqueo de la aplicación si se abusa     | OAuth oficial, caché de respuestas, pausas entre peticiones                   |
| Mirrors que bloquean por IP o desaparecen  | La descarga en lote falla                | Varios mirrors, reanudar sin perder avance, link al set oficial como respaldo |
| Detección de patrones poco precisa         | Recomendaciones "para pulir" malas       | Empezar con reglas simples, validar con jugadores reales, ajustar umbrales    |
| Cambios en la base Realm de lazer          | Lectura o colecciones dejan de funcionar | Tratarlo como función opcional; no escribir en Realm en la v1                 |
| Sesgo del "robar pp" hacia mapas de farmeo | El jugador sólo juega un tipo de mapa    | Mezclar siempre con la lista "para pulir"                                     |

La herramienta sólo lee datos públicos y recomienda mapas; no automatiza el juego ni modifica el cliente, así que no choca con las reglas de juego de osu!.

**Decisiones abiertas**

- [ ] Nombre definitivo del proyecto (osu!path es provisional; revisar uso de la marca osu!).
- [ ] ¿La descarga en lote vive sólo en la CLI o también en la web?
- [ ] ¿Hace falta base de datos propia desde el MVP o basta con caché?
- [ ] Umbrales de "jugadores cercanos": por puesto en el país o por rango de pp.
- [ ] Licencia del repositorio.

## Hoja de ruta

El proyecto arranca por un prototipo de la página con datos reales, antes de montar base de datos, login o infraestructura.

&#91;embedded content: hoja de ruta · 4 fases, 3 pruebas\]

Cada fase pasa una prueba antes de abrir la siguiente: si las listas del prototipo no sirven al jugar, se ajustan las reglas antes de construir el MVP.

**Primer paso:** crear el repo desde el boilerplate y construir la Fase 0 en cuatro PRs. Cada instrucción para Claude Code se prepara al arrancar ese PR.

1. **chore: arranque del proyecto.** Repo desde el template, ADR 001 (qué es osu!path, alcance de la Fase 0 y sus tres flujos críticos), variables `OSU_CLIENT_ID` y `OSU_CLIENT_SECRET` en `env.ts` y `.env.example`, y el cliente de la API de osu! con token de client credentials y sus pruebas.
2. **feat: perfil del jugador.** Página `/u/[usuario]` con la tarjeta del jugador y su estilo calculado desde el top 100 (DT o nomod, estrellas, BPM, duración, aim/speed). Reglas en `src/features/profile` con pruebas en Vitest.
3. **feat: listas de mapas.** Pestañas "Para tu estilo" y "Robar pp" (jugadores cercanos del país por el ranking de la API), sin mapas ya jugados, con dificultad, mods, pp de referencia y link al set.
4. **feat: descarga y lista para pulir.** Comando de descarga copiable por lista (script de Bun que reutiliza el de hoy) y una primera lista "Para pulir" con la regla simple de aim/speed. E2E de los tres flujos.

## Métricas de éxito

La métrica principal es si los jugadores que siguen las recomendaciones suben su pp; el primer caso de prueba es el propio autor.

| Métrica                                       | Cómo se mide                                        | Meta inicial                                                      |
| --------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------- |
| Subida de pp del usuario piloto               | pp total antes y después                            | De 3.132 pp (#970 de Colombia) al top 500 del país (4.264 pp hoy) |
| Tasa de pase de los mapas recomendados        | Plays pasadas / intentos en mapas recomendados      | Mayor que la tasa en mapas elegidos a ciegas (hoy 2 de 18)        |
| Recomendaciones que entran al top del jugador | Mapas recomendados que aparecen en su top 100       | Por definir tras el piloto                                        |
| Tiempo hasta tener una lista                  | Desde escribir el usuario hasta ver recomendaciones | Menos de 1 minuto                                                 |
| Uso del proyecto abierto                      | Estrellas, forks y usuarios del sitio               | Por definir al publicar                                           |

## Código abierto

El repositorio arranca privado en GitHub y se abre cuando el prototipo y el README estén listos, con licencia por decidir (MIT es la candidata por ser simple y permisiva).

- **Repositorio:** un solo proyecto creado desde el boilerplate personal (template de GitHub), sin monorepo: páginas, scripts de Bun y features compartidos en el mismo repo.
- **README:** qué hace, capturas del prototipo, cómo correrlo en local y cómo registrar una aplicación OAuth de osu!.
- **Secretos:** las credenciales OAuth van en variables de entorno y nunca en el repositorio; se incluye un `.env.example`.
- **Contribución:** guía de contribución, issues etiquetados para nuevos colaboradores y una sección para proponer reglas de detección de patrones.
- **Comunidad:** publicar el proyecto en los foros de osu! y en la lista de proyectos de la wiki cuando la v1 esté estable.
- **Créditos:** reconocer a rosu-pp, a los mirrors usados y a las herramientas de referencia.
