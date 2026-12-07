/*
 * Downloads osu! beatmap sets as .osz files from third-party mirrors (osu!'s own download asks
 * for a login), to drag into osu!lazer afterwards.
 *
 *   bun run maps:download <setId> <setId> ...
 *   bun run maps:download --user <usuario> --list estilo|pulir|robar (o style|polish|steal)
 *
 * The second form computes the list with the same features as the web (src/features), so it
 * needs OSU_CLIENT_ID and OSU_CLIENT_SECRET in .env (Bun loads it). --out <folder> changes where
 * the files go (by default ~/Downloads/osu-mapas). Sets downloaded before are skipped:
 * .descargados.txt in that folder keeps them, because osu!lazer deletes the .osz it imports.
 */
import { appendFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { loadProfile } from '../src/features/profile/load-profile';
import { LIST_KEYS, listsInput, loadMapLists } from '../src/features/recommendations/load-lists';
import { formatFor } from '../src/lib/format';

const f = formatFor('es'); // the script speaks Spanish, like its messages
import { plainApi } from '../src/lib/osu-api/api';
import { createOsuClient } from '../src/lib/osu-api/client';

// Third-party mirrors, tried in order. Some block requests that don't look like a browser's.
const MIRRORS = [
  (id: number) => `https://catboy.best/d/${id}`,
  (id: number) => `https://api.nerinyan.moe/d/${id}`,
  (id: number) => `https://osu.direct/api/d/${id}`,
  (id: number) => `https://beatconnect.io/b/${id}`,
];
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  Accept: 'application/octet-stream,application/x-osu-beatmap-archive,*/*',
};
const PAUSE_MS = 1_500; // between downloads, so the mirrors don't throttle
const LIMITED_WAIT_MS = 60_000; // one more try after this when the mirrors throttle

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { user: { type: 'string' }, list: { type: 'string' }, out: { type: 'string' } },
});
const OUT_DIR = values.out ?? join(homedir(), 'Downloads', 'osu-mapas');
const DONE_FILE = join(OUT_DIR, '.descargados.txt');
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** The sets of a list, computed like the web does, with a guide of which difficulty and mods to play. */
async function setsOfList(username: string, list: string): Promise<Map<number, string>> {
  if (!(list in LIST_KEYS))
    fail('--list tiene que ser estilo, pulir o robar (en inglés: style, polish o steal).');
  const clientId = process.env['OSU_CLIENT_ID'];
  const clientSecret = process.env['OSU_CLIENT_SECRET'];
  if (!clientId || !clientSecret) fail('Pon OSU_CLIENT_ID y OSU_CLIENT_SECRET en .env primero.');
  const api = plainApi(createOsuClient({ clientId, clientSecret }));

  console.log(`Calculando la lista "${list}" de ${username}...`);
  const result = await loadProfile(api, username);
  if (result.status === 'not-found') fail(`No existe el jugador ${username} en osu!.`);
  if (result.status === 'few-scores') fail(`${username} tiene muy pocos scores para armar listas.`);
  const lists = await loadMapLists(api, listsInput(result.player, result.profile));
  if (lists.status === 'no-nearby')
    fail('No hay jugadores por encima en su país para armar listas.');

  const maps = lists[LIST_KEYS[list as keyof typeof LIST_KEYS]];
  for (const map of maps) {
    const mods = map.mods.join('') || 'NM';
    console.log(
      `  ${map.artist} - ${map.title} [${map.version}] +${mods} · ${f.stars(map.stars)} · ~${f.pp(map.refPp)}`,
    );
  }
  return new Map(maps.map((map) => [map.setId, `${map.artist} - ${map.title}`]));
}

const safeName = (name: string) => name.replace(/[/\\:*?"<>|]/g, '').slice(0, 120);

/** The sets downloaded before: the log, plus any .osz still in the folder. */
async function loadDone(): Promise<Set<number>> {
  const done = new Set<number>();
  const log = await readFile(DONE_FILE, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return ''; // a new folder: nothing downloaded yet
    throw error;
  });
  for (const line of log.split('\n')) if (line.trim()) done.add(Number(line));
  for (const file of await readdir(OUT_DIR)) {
    const id = Number(file.split(/[ .]/)[0]);
    if (file.endsWith('.osz') && id) done.add(id);
  }
  // Written back, so a .osz that osu!lazer deletes on import is still counted next time.
  await writeFile(DONE_FILE, [...done].map((id) => `${id}\n`).join(''));
  return done;
}

/** Tries every mirror; "limited" when half of them or more throttled or refused. */
async function tryMirrors(id: number, file: string): Promise<'ok' | 'fail' | 'limited'> {
  const errors: string[] = [];
  let limited = 0;
  for (const mirror of MIRRORS) {
    const url = mirror(id);
    const host = new URL(url).host;
    try {
      const response = await fetch(url, { headers: HEADERS, redirect: 'follow' });
      if (!response.ok) {
        if (response.status === 429 || response.status === 403) limited += 1;
        errors.push(`${host}: HTTP ${response.status}`);
        continue;
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      // An .osz is a zip and starts with "PK"; anything else is the mirror's error page.
      if (bytes.length < 1000 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        errors.push(`${host}: no es un .osz (${bytes.length} bytes)`);
        continue;
      }
      await writeFile(file, bytes);
      return 'ok';
    } catch (error) {
      errors.push(`${host}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.log(`    ${errors.join(' | ')}`);
  return limited >= MIRRORS.length / 2 ? 'limited' : 'fail';
}

/** Downloads a set; stops the whole run, cleanly, if the mirrors keep throttling after a wait. */
async function download(id: number, name: string): Promise<boolean> {
  const file = join(OUT_DIR, name ? `${id} ${safeName(name)}.osz` : `${id}.osz`);
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const result = await tryMirrors(id, file);
    if (result !== 'limited') return result === 'ok';
    if (attempt === 1) {
      console.log('    Los mirrors están frenando: espero 60 s y reintento...');
      await sleep(LIMITED_WAIT_MS);
    }
  }
  fail(
    '\nLos mirrors siguen bloqueando las descargas (límite por IP).\n' +
      'Vuelve a correr el mismo comando en unas horas: sigue desde donde quedó.',
  );
}

let sets: Map<number, string>;
if (values.user || values.list) {
  if (!values.user || !values.list)
    fail('Usa --user <usuario> y --list estilo|pulir|robar juntos.');
  sets = await setsOfList(values.user, values.list);
} else {
  const ids = positionals.map(Number);
  if (ids.length === 0 || ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    fail('Uso: bun run maps:download <setId> ... | --user <usuario> --list estilo|pulir|robar');
  }
  sets = new Map(ids.map((id) => [id, '']));
}

await mkdir(OUT_DIR, { recursive: true });
const done = await loadDone();
const pending = [...sets.keys()].filter((id) => !done.has(id));
console.log(
  `\n${sets.size} sets, ${sets.size - pending.length} ya descargados, ${pending.length} por bajar. Carpeta: ${OUT_DIR}\n`,
);

const failed: string[] = [];
for (const [index, id] of pending.entries()) {
  const name = sets.get(id) ?? '';
  const ok = await download(id, name);
  if (ok) await appendFile(DONE_FILE, `${id}\n`);
  else failed.push(`${name || id} → https://osu.ppy.sh/beatmapsets/${id}`);
  console.log(`${ok ? '✔' : '✘'} [${index + 1}/${pending.length}] ${name || id}`);
  await sleep(PAUSE_MS);
}

console.log(`\nListo: ${pending.length - failed.length}/${pending.length} descargados.`);
if (failed.length > 0) {
  console.log('No se pudieron bajar (descárgalos a mano desde osu!, con tu sesión):');
  for (const line of failed) console.log(`  ${line}`);
}
console.log('\nArrastra los .osz de esa carpeta a la ventana de osu!lazer.');
