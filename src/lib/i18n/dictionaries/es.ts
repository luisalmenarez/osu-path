import type { Format } from '@/lib/format';
import type {
  AxisGap,
  ListSentence,
  NextStep,
  NumberRange,
  PolishChip,
  ReplayReason,
} from '@/lib/i18n/messages';

/*
 * Every text of the site in Spanish (es-CO), the default language. en.ts has the same keys
 * (dictionaries.test.ts checks it). osu! terms stay as they are: pp, aim, speed, stamina, DT, HD,
 * HR, nomod.
 */

const below = (band: NumberRange, f: Format) =>
  `Un poco por debajo de tu zona (${f.starsRange(band.low, band.high)} con mods)`;

const missCount = (count: number) => (count === 1 ? '1 miss' : `${count} misses`);

export const es = {
  site: {
    homeTitle: 'osu!path · Qué mapas de osu! jugar después',
    description: 'Mapas de osu! para tu estilo, para pulir lo que te falta y para robar pp.',
    footer:
      'osu!path es un proyecto de código abierto de la comunidad. Datos de la API pública de osu!. No está afiliado a osu! ni a ppy.',
    language: 'Idioma',
    themeToLight: 'Cambiar a tema claro',
    themeToDark: 'Cambiar a tema oscuro',
    newTab: '(se abre en una pestaña nueva)',
  },
  nav: {
    home: 'Inicio',
    breadcrumb: 'Migas de pan',
    tabs: (name: string) => `Secciones de ${name}`,
    summary: 'Resumen',
    nearby: 'Cercanos y meta',
    recent: 'Recientes',
    progress: 'Progreso',
    practice: 'Práctica',
    compare: 'Comparar',
  },
  me: {
    thisIsMe: 'Este soy yo',
    itsYou: 'Eres tú',
    menu: 'Mi perfil',
    profile: 'Mi perfil',
    nearby: 'Cercanos y meta',
    compare: 'Compararme con…',
    forget: 'Dejar de ser este jugador',
  },
  home: {
    howItWorks: 'Cómo funciona',
    badge: 'Para jugadores de osu!standard',
    title: 'Descubre qué mapa jugar para ',
    titleHighlight: 'subir tu pp',
    intro:
      'Leemos tu perfil, entendemos cómo juegas y te damos mapas nuevos: de tu estilo, para pulir lo que te falta y los que farmean los jugadores cerca de tu puesto.',
    linkHint: 'También puedes pegar el link de tu perfil.',
    tryWith: 'O prueba con',
    steps: [
      {
        title: 'Leemos tu top 100',
        text: 'Tus mejores plays dicen si eres de DT o nomod, en qué estrellas y BPM rindes, y si tu fuerte es el aim o el speed.',
      },
      {
        title: 'Miramos a quienes están cerca',
        text: 'Revisamos el top de los jugadores de tu país justo por encima de ti y sacamos los mapas que tú no has jugado.',
      },
      {
        title: 'Te damos tu ruta',
        text: 'Tres listas con la dificultad y los mods exactos: para tu estilo, para pulir lo que te falta y para robar pp.',
      },
    ],
  },
  search: {
    label: 'Escribe tu usuario de osu!',
    // Short: it has to fit next to the button at 390 px.
    placeholder: 'Tu usuario de osu!',
    submit: 'Ver mi ruta',
    headerLabel: 'Buscar jugador',
    headerPlaceholder: 'Busca otro jugador',
  },
  style: { dt: 'Jugador de DT', nomod: 'Jugador nomod', mixed: 'Mixto' },
  player: {
    fallbackTitle: 'Jugador',
    metaDescription: (style: string, pp: string) =>
      `${style} con ${pp}. Su carta y los mapas para su estilo, para pulir y para robar pp en osu!path.`,
    loading: 'Cargando el perfil…',
    notFound: {
      title: 'No encontramos a ese jugador',
      text: 'Revisa cómo se escribe el usuario de osu!, o pega el link de su perfil.',
    },
    unavailable: {
      title: 'osu! no responde',
      text: 'No pudimos consultar la API de osu!. Intenta de nuevo en unos minutos.',
    },
    fewScores: {
      title: 'Aún no hay suficientes plays',
      text: (name: string) =>
        `${name} necesita al menos 10 scores en su top para que podamos leer su estilo.`,
    },
    profile: 'Tu perfil',
    skills: 'Tus habilidades',
    nextStep: 'Tu siguiente paso',
    nextStepLink: 'Ver mapas para pulir',
    ranges: { stars: 'Estrellas con mods', bpm: 'BPM efectivo', length: 'Duración' },
    ceiling: 'Tu techo',
    top10: (stars: string) => `Top 10: ${stars} con mods`,
    topPlays: 'Tus mejores plays',
    showMore: (count: number) => `Ver más (${count})`,
    showLess: 'Ver menos',
    by: (artist: string) => `de ${artist}`,
    grade: (name: string) => `Rango ${name}`,
    grades: {
      XH: 'SS plateado',
      X: 'SS',
      SH: 'S plateado',
      S: 'S',
      A: 'A',
      B: 'B',
      C: 'C',
      D: 'D',
      F: 'F',
    },
    weighted: 'Lo que suma a tu pp total: el pp de la play por su peso en tu top',
    estimatedStars:
      'Estrellas estimadas: osu!path mide la dificultad con mods de tus 10 mejores plays y estima el resto con ellas',
    estimated: 'estimadas',
    performance: 'Performance',
    countryRank: (country: string) => `Puesto en ${country}`,
    globalRank: 'Puesto global',
    accuracy: 'Precisión',
    playStyle: 'Estilo de juego',
    styleBars: { dt: 'DT / NC', hd: 'HD', noSpeed: 'Sin mods de velocidad', hr: 'HR' },
    download: 'Descargar mi carta',
    share: 'Compartir',
    shareTitle: (name: string) => `${name} en osu!path`,
    linkCopied: 'Enlace copiado',
    linkFailed: 'No se pudo copiar el enlace',
    tapAgain: 'Toca otra vez para compartir',
  },
  radar: {
    axes: { aim: 'Aim', speed: 'Speed', accuracy: 'Precisión', bpm: 'BPM', stamina: 'Stamina' },
    description: (v: Record<'aim' | 'speed' | 'accuracy' | 'bpm' | 'stamina', string>) =>
      `Radar: aim ${v.aim}, speed ${v.speed}, precisión ${v.accuracy}, BPM ${v.bpm}, stamina con mapas de ${v.stamina}`,
  },
  nextStep: {
    title: { speed: 'Sube tu speed', aim: 'Sube tu aim', stamina: 'Aguanta mapas más largos' },
    reason({ key, values }: NextStep, f: Format): string {
      const [mine, theirs] = f.shares([values.aim, values.reference]);
      const range = values.stars ? ` (${f.starsRange(values.stars.low, values.stars.high)})` : '';
      if (key === 'stamina') {
        return `En tus plays el aim pesa el ${mine} de la dificultad, parejo con el ${theirs} de los mapas de tu rango${range}: el siguiente paso es sostener tu nivel en mapas más largos.`;
      }
      return `En tus plays el aim pesa el ${mine} de la dificultad; en los mapas de tu rango${range}, el ${theirs}. Tu ${key} se queda atrás: los mapas que piden más ${key} te dan el siguiente salto.`;
    },
  },
  lists: {
    title: 'Mapas para ti',
    tablist: 'Listas de mapas',
    names: { estilo: 'Para tu estilo', pulir: 'Para pulir', robar: 'Robar pp' },
    loading:
      'Estamos leyendo los tops de los jugadores cerca de ti. La primera vez tarda unos segundos.',
    empty:
      'Por ahora no hay mapas para esta lista. Vuelve después de unas sesiones: los tops de los jugadores cercanos cambian.',
    noNearby: {
      title: 'No hay jugadores por encima en tu país',
      text: 'Las listas salen del top de los jugadores que están justo encima de ti en el ranking de tu país.',
    },
    unavailable: {
      title: 'No pudimos armar tus listas',
      text: 'osu! no respondió a tiempo. Intenta de nuevo en unos minutos.',
    },
    copy: 'Copiar comando',
    copied: 'Copiado',
    copyFailed: 'No se pudo copiar: selecciónalo y cópialo a mano.',
    withMods: (stars: string) => `${stars} con mods`,
    holders: (n: number) => `En ${n} ${n === 1 ? 'top' : 'tops'}`,
    polishChip({ key, values }: PolishChip, f: Format): string {
      if (key === 'length') return `Dura ${f.duration(values.seconds)}`;
      const [share = ''] = f.shares([values.share, values.reference]);
      return `${values.skill === 'aim' ? 'Aim' : 'Speed'} ${share}`;
    },
    sentence({ key, values: v }: ListSentence, f: Format): string {
      switch (key) {
        case 'style': {
          const kind = { dt: 'DT', nomod: 'sin mods de velocidad', mixed: 'con cualquier mod' };
          const zone = v.zone
            ? `: ${f.starsRange(v.zone.stars.low, v.zone.stars.high)} con mods, BPM ${f.integer(v.zone.bpm.low)}–${f.integer(v.zone.bpm.high)} y ${f.duration(v.zone.length.low)}–${f.duration(v.zone.length.high)}, con un poco de margen`
            : '';
          return `Mapas nuevos ${kind[v.style]} dentro de tu rango cómodo${zone}. El pp es la mediana de los jugadores cercanos que lo tienen.`;
        }
        case 'polishStamina':
          return `${below(v.band, f)} y más largos que la mediana de tu top (${f.duration(v.median)}), para sostener tu nivel más tiempo.`;
        case 'polishStaminaLoosened':
          return `${below(v.band, f)} y de duración cercana o mayor que la mediana de tu top (${f.duration(v.median)}): van de ${f.duration(v.shortest)} a ${f.duration(v.longest)}, para sostener tu nivel más tiempo.`;
        case 'polishEmpty': {
          const [theirs] = f.shares([v.reference, v.reference]);
          return `${below(v.band, f)} y con más ${v.skill} que los mapas de tu rango, donde es el ${theirs} de la dificultad.`;
        }
        case 'polishMore': {
          const [top, theirs] = f.shares([v.most, v.reference]);
          return `${below(v.band, f)} y con más ${v.skill} que los mapas de tu rango: ahí es el ${theirs} de la dificultad, y estos mapas llegan al ${top}.`;
        }
        case 'polishLoosened': {
          const [from, to, theirs] = f.shares([v.least, v.most, v.reference]);
          return `${below(v.band, f)}, los que más ${v.skill} piden: ahí los mapas de tu rango tienen el ${theirs} de la dificultad, y estos van del ${from} al ${to}.`;
        }
        case 'steal':
          return `Del top de los ${v.nearby} jugadores justo encima de ti en tu país. Dan más que tu play #50 (${f.pp(v.ppToBeat)}) y llegan hasta tu techo + ${f.stars(v.reach, 1)}; primero los de los mods que más juegas.`;
      }
    },
  },
  maps: {
    nav: 'Mapas',
    title: 'Explora mapas',
    titleLead: 'Explora ',
    titleHighlight: 'mapas',
    description:
      'Mapas de osu! medidos por osu!path: estrellas con mods, BPM, duración, aim y speed, y en cuántos tops de jugadores aparecen.',
    intro:
      'Cada mapa que osu!path mide al leer un perfil queda aquí, con sus estrellas con mods y los tops de jugadores donde aparece. Filtra por tu zona y ábrelo para ver su radar.',
    measured: (sets: number) => `${sets} sets medidos`,
    filters: 'Filtros',
    stars: 'Estrellas con mods',
    bpm: 'BPM efectivo',
    length: 'Duración',
    from: 'Desde',
    to: 'Hasta',
    lengthHint: 'En m:ss, por ejemplo 1:30',
    mods: 'Mods',
    modOptions: { all: 'Todos', nm: 'Sin mods', dt: 'DT', hr: 'HR', hd: 'HD' },
    skill: 'Habilidad',
    skillOptions: { all: 'Cualquiera', aim: 'Más aim', speed: 'Más speed', long: 'Más largos' },
    sort: 'Ordenar por',
    sortOptions: { popular: 'Popularidad', stars: 'Estrellas', pp: 'pp' },
    apply: 'Aplicar filtros',
    clear: 'Quitar filtros',
    count: (n: number) => `${n} ${n === 1 ? 'mapa' : 'mapas'}`,
    results: 'Mapas del catálogo',
    showMore: 'Ver más mapas',
    forMyLevel: 'Para mi nivel',
    levelOf: (name: string) => `Con el rango cómodo de ${name}`,
    empty: {
      title: 'Ningún mapa con estos filtros',
      text: 'Prueba con un rango más amplio o quita algún filtro.',
    },
    unavailable: {
      title: 'El catálogo no está disponible',
      text: 'No pudimos leer los mapas. Intenta de nuevo en unos minutos.',
    },
  },
  map: {
    fallbackTitle: 'Mapa',
    metaDescription: (title: string, artist: string, creator: string | null, count: number) =>
      `${title} de ${artist}${creator ? `, mapeado por ${creator}` : ''}: ${count === 1 ? '1 dificultad medida' : `${count} dificultades medidas`} con estrellas con mods, BPM, aim, speed y los jugadores que lo tienen en su top.`,
    by: (artist: string) => `de ${artist}`,
    mappedBy: 'Mapeado por',
    openInOsu: 'Ver en osu!',
    difficulties: 'Dificultades',
    withMods: 'con mods',
    radar: 'Cómo se juega',
    radarAxes: { aim: 'Aim', speed: 'Speed', bpm: 'BPM', length: 'Duración' },
    radarDescription: (v: Record<'aim' | 'speed' | 'bpm' | 'length', string>) =>
      `Radar del mapa: aim ${v.aim}, speed ${v.speed}, ${v.bpm} BPM y ${v.length} de duración, en las escalas del radar del jugador`,
    stars: 'Estrellas',
    pp: 'pp en los tops',
    tops: 'En los tops',
    topsText: 'Jugadores que lo tienen en su top, medidos por osu!path, con el pp de su play.',
    topsEmpty: 'Todavía ningún top medido lo tiene.',
    notFound: {
      title: 'Aún no tenemos este mapa',
      text: 'osu!path guarda los mapas que mide al leer perfiles. Este todavía no ha salido en ninguno.',
    },
  },
  download: {
    one: 'Descargar',
    busy: 'Descargando…',
    done: 'Descargado',
    direct: 'Enlace directo',
    all: (n: number) => `Descargar todos (${n})`,
    allDone: 'Todos descargados',
    hintFolder: 'Elige una carpeta, por ejemplo la de Songs de osu!.',
    hintZip: 'Al terminar se guarda un .zip: descomprímelo y arrastra los .osz a osu!.',
    cancel: 'Cancelar',
    progress: (current: number, total: number, size: string) =>
      `Bajando ${current} de ${total} · ${size}`,
    inFolder: ({ saved, canceled }: { saved: number; canceled: boolean }) =>
      `${canceled ? 'Cancelado' : 'Listo'}: ${saved} ${saved === 1 ? 'mapa guardado' : 'mapas guardados'} en la carpeta.`,
    fetched: ({ saved, canceled }: { saved: number; canceled: boolean }, size: string) =>
      `${canceled ? 'Cancelado' : 'Listo'}: ${saved} ${saved === 1 ? 'mapa bajado' : 'mapas bajados'} (${size}).`,
    saveZip: (n: number) => `Guardar .zip (${n} ${n === 1 ? 'mapa' : 'mapas'})`,
    saveZipPart: (part: number, parts: number, n: number) =>
      `Guardar .zip ${part} de ${parts} (${n} ${n === 1 ? 'mapa' : 'mapas'})`,
    zipSaved: 'guardado',
    zipName: (list: string, part: number, parts: number) =>
      `osu!path - ${list}${parts > 1 ? ` (${part} de ${parts})` : ''}.zip`,
    tooBig: (size: string, parts: number) =>
      `Son ${size}, más de 500 MB: se guardan en ${parts} .zip para no llenar la memoria del navegador.`,
    failed: (n: number) =>
      `${n} ${n === 1 ? 'mapa no se pudo' : 'mapas no se pudieron'} bajar de ningún mirror:`,
    failedList: 'Mapas que no se pudieron bajar',
    source:
      'Los mapas vienen de mirrors de la comunidad. Con doble clic al .osz se abre en osu!. ¿Prefieres la fuente oficial? La tarjeta abre la página del mapa en osu!, donde lo descargas con tu sesión iniciada.',
    phone: 'En el celular se descargan, pero los .osz se importan en osu! de computador.',
    terminal: '¿Usas la terminal?',
    terminalText:
      'El script del repo baja la lista completa y lleva su propio registro en .descargados.txt.',
  },
  ladder: {
    title: (name: string) => `${name} · Cercanos y meta`,
    description: (name: string, country: string) =>
      `Dónde está ${name} frente a los jugadores de ${country} y cuánto pp le falta para su próxima meta.`,
    place: (country: string) => `Tu lugar en ${country}`,
    loading: 'Leyendo el ranking de tu país…',
    goal: 'Tu meta',
    goalName: (rank: number, round: boolean, f: Format) =>
      rank === 1 ? 'El #1 del país' : round ? `Top ${f.integer(rank)}` : `Puesto ${f.rank(rank)}`,
    realistic: 'Meta realista',
    realisticNote: (pp: string) => `Hasta donde llegas con 3 plays como tu mejor (${pp}).`,
    realisticFallback:
      'Con 3 plays como tu mejor todavía no pasas a nadie: esta es tu siguiente cifra redonda.',
    likeBest: (pp: string) => `Con plays como tu mejor (${pp})`,
    about: (n: string) => `unas ${n}`,
    tooMany: 'no alcanzan',
    missing: 'Te faltan',
    goalAt: (rank: string, pp: string) => `El puesto ${rank} tiene ${pp} hoy.`,
    progress: (share: string) => `Llevas el ${share} del pp de la meta`,
    reached: (rank: string) =>
      `Ya tienes más pp que el puesto ${rank}: el ranking del país se actualiza una vez al día. Prueba una meta más alta.`,
    goalUnavailable: 'osu! no tiene ese puesto en el ranking ahora mismo. Prueba otra meta.',
    toReach: 'Para llegar',
    onePlay: 'Con una play',
    threePlays: 'Con tres plays',
    each: 'cada una',
    pickGoal: 'Cambiar la meta',
    customGoal: 'Otro puesto del país',
    apply: 'Ver',
    simulator: {
      title: 'Simulador',
      label: 'Si haces una play de',
      slider: 'pp de la play',
      presets: 'Probar con',
      best: 'Tu mejor play',
      forGoal: 'La de la meta',
      gain: 'Tu pp total sube',
      total: (pp: string) => `y llegas a ${pp}`,
      near: 'Quedarías cerca del puesto',
      above: 'Quedarías en el puesto',
      orBetter: 'o más arriba',
      climb: (n: string) => `Subes ${n} ${n === '1' ? 'puesto' : 'puestos'}`,
      stay: 'Sin cambio de puesto',
      noGain: 'Esa play no entra en tu top 100: tu pp total no cambia.',
      note: 'Con la ponderación de osu!: cada play de tu top pesa 0,95 elevado a su posición, y solo cuentan las 100 mejores. El pp de bonus no cambia.',
    },
    nearby: 'Jugadores cerca de ti',
    nearbyNote: (n: number, country: string) =>
      `Los ${n} jugadores justo encima de ti en ${country}: su estilo, su radar y cuánto pp te llevan.`,
    legend:
      'Radar: precisión arriba, BPM a la derecha y stamina a la izquierda. El relleno es el jugador; la línea, tú.',
    styleShort: { dt: 'DT', nomod: 'Nomod', mixed: 'Mixto' },
    you: 'Tú',
    ahead: (pp: string) => `${pp} más que tú`,
    behind: (pp: string) => `${pp} menos que tú`,
    radar: (name: string, accuracy: string, bpm: string, length: string) =>
      `Radar de ${name}: precisión ${accuracy}, BPM ${bpm}, stamina con mapas de ${length}`,
    first: {
      title: 'Eres el #1 de tu país',
      text: 'No hay nadie por encima de ti: tu siguiente meta está en el ranking global.',
    },
    noRank: {
      title: 'Aún no tienes puesto en tu país',
      text: 'osu! le da puesto a quien jugó en los últimos meses. Juega unas partidas y vuelve.',
    },
    unavailable: {
      title: 'No pudimos leer el ranking',
      text: 'osu! no respondió a tiempo. Intenta de nuevo en unos minutos.',
    },
  },
  progress: {
    title: (name: string) => `${name} · Progreso`,
    description: (name: string) => `Cómo suben el pp y el puesto de ${name} en osu!, día a día.`,
    heading: (name: string) => `El progreso de ${name}`,
    intro: 'Una foto al día de su pp y su puesto en osu!.',
    stats: 'Resumen del progreso',
    week: 'Últimos 7 días',
    month: 'Últimos 30 días',
    bestDay: 'Mejor día',
    streak: 'Racha',
    places: (places: number, global: boolean, country: string, f: Format) =>
      places === 0
        ? `Mismo puesto ${global ? 'en el mundo' : `en ${country}`}`
        : `${f.signed(places)} ${Math.abs(places) === 1 ? 'puesto' : 'puestos'} ${global ? 'en el mundo' : `en ${country}`}`,
    noPp: 'Aún sin dos días de pp',
    noChange: 'Aún sin dos días para comparar',
    bestDayNone: 'Aún sin un día que sume pp',
    streakDays: (days: number) => (days === 1 ? '1 día' : `${days} días`),
    streakNote: 'Seguidos, con más pp que el día anterior',
    filters: 'Qué mostrar',
    range: { label: 'Rango', '7d': '7 días', '30d': '30 días', todo: 'Todo' },
    scope: { label: 'Puesto', country: (country: string) => `En ${country}`, global: 'Global' },
    ppChart: 'pp',
    rankChart: (global: boolean, country: string) =>
      global ? 'Puesto global' : `Puesto en ${country}`,
    goal: 'Meta realista',
    explore: (chart: string) => `${chart}: recorre los días con las flechas`,
    table: (chart: string) => `${chart}, día a día`,
    day: 'Día',
    empty: 'Sin días en este rango.',
    oneDay: 'Por ahora hay un solo día: la línea aparece mañana.',
    seeded: (day: string) =>
      `Hasta el ${day} solo hay puesto global: sale del historial de 90 días de osu!, que no guarda el pp ni el puesto en el país.`,
    howItWorks: (name: string) =>
      `Guardamos una foto de ${name} cada día que alguien abre su perfil. Si eres tú, marca "Este soy yo" en tu carta y la tomamos todos los días.`,
    off: {
      title: 'El historial no está disponible',
      text: 'Este sitio corre sin base de datos, así que no guarda una foto de cada día.',
    },
    unavailable: {
      title: 'No pudimos leer el historial',
      text: 'La base de datos no respondió. Intenta de nuevo en unos minutos.',
    },
    card: {
      title: 'Esta semana',
      link: 'Ver progreso',
    },
  },
  recent: {
    title: (name: string) => `${name} · Recientes`,
    description: (name: string) =>
      `Las plays de ${name} en las últimas 24 horas, también las fallidas, y los mapas que vale la pena repetir.`,
    loading: 'Leyendo tus plays recientes…',
    session: 'Tu sesión',
    window: 'Últimas 24 horas · se actualiza cada 5 minutos',
    plays: 'Plays',
    passes: 'Pasadas',
    bestPp: 'Mejor pp',
    intoTop: 'Entraron a tu top',
    list: 'Tus plays recientes',
    replay: 'Para repetir',
    replayIntro:
      'Mapas que casi fueron tuyos: pasados con 0 a 2 misses pero con menos precisión que tu top, o fallados ya cerca del final.',
    replayEmpty: 'Nada para repetir: ninguna play reciente quedó a un paso.',
    misses: missCount,
    combo: (combo: string) => `${combo}x`,
    failedAt: (share: string) => `Falló al ${share}`,
    inTop: 'Entró a tu top',
    reason: (reason: ReplayReason, f: Format) => {
      if (reason.key === 'nearEnd') {
        return `Fallaste al ${f.percent(reason.values.progress * 100)} del mapa: ya casi era tuyo`;
      }
      const { misses, accuracy, target, gain, pp } = reason.values;
      const played = `${missCount(misses)} y ${f.percent(accuracy * 100, 2)}`;
      const goal = f.percent(target * 100, 1);
      if (gain != null && gain >= 1) return `${played}: con ${goal} ganarías unos ${f.pp(gain)}`;
      if (pp != null) return `${played}: con ${goal} la play valdría unos ${f.pp(pp)}`;
      return `${played}: tu top promedia ${goal}`;
    },
    empty: {
      title: 'Sin plays en las últimas 24 horas',
      text: (name: string) =>
        `${name} no ha jugado osu!standard desde ayer. Después de una sesión, sus plays aparecen aquí en unos minutos.`,
    },
    unavailable: {
      title: 'osu! no responde',
      text: 'No pudimos leer las plays recientes. Intenta de nuevo en un momento.',
    },
  },
  practice: {
    add: 'Practicar',
    saved: 'En práctica',
    map: (title: string, version: string) => `${title} [${version}]`,
    needMe: 'Para guardar mapas en tu lista de práctica, primero di quién eres.',
    findMe: 'Busca tu perfil y toca "Este soy yo" en su carta',
    title: (name: string) => `${name} · Práctica`,
    description: (name: string) =>
      `Los mapas que ${name} guardó para practicar, con su estado: por jugar, jugando o dominado.`,
    loading: 'Leyendo la lista de práctica…',
    intro:
      'Los mapas que guardaste con "Practicar", con su dificultad y mods. El estado sale de tus plays recientes y tu top: jugando si lo intentaste en las últimas 24 horas, dominado con un A o mejor a la precisión de tu top. Puedes cambiarlo a mano.',
    list: (name: string) => `Lista de práctica de ${name}`,
    statuses: { TO_PLAY: 'Por jugar', PLAYING: 'Jugando', MASTERED: 'Dominado' },
    auto: (status: string) => `Automático: ${status}`,
    status: (map: string) => `Estado de ${map}`,
    remove: (map: string) => `Quitar ${map} de la lista`,
    count: (count: number, status: string) => `${count} ${status.toLowerCase()}`,
    local: 'La base de datos no está disponible: esta lista vive solo en este navegador.',
    downloadName: 'practica',
    empty: {
      title: 'Tu lista está vacía',
      text: 'Toca "Practicar" en cualquier mapa (tus listas, el catálogo o "Para repetir") y aparece aquí.',
    },
    emptyOther: {
      title: 'Sin mapas para practicar',
      text: (name: string) => `${name} aún no ha guardado mapas para practicar.`,
    },
    elsewhere: {
      title: 'Esta lista vive en otro navegador',
      text: (name: string) =>
        `Sin base de datos, la lista de ${name} se guarda solo en el navegador donde dijo "Este soy yo".`,
    },
  },
  compare: {
    headerLink: 'Comparar',
    title: (first: string, second: string) => `${first} vs ${second}`,
    metaDescription: (first: string, second: string) =>
      `${first} frente a ${second}: pp, habilidades, rangos y los mapas de ${second} que ${first} no ha jugado, en osu!path.`,
    fallbackTitle: 'Comparar jugadores',
    alt: 'Dos cartas de jugador de osu!path, una frente a la otra',
    loading: 'Cargando a los dos jugadores…',
    form: {
      title: 'Compara a dos jugadores',
      intro:
        'Escribe dos usuarios de osu!: sus habilidades lado a lado y los mapas del top del segundo que el primero no ha jugado.',
      first: 'Primer jugador',
      second: 'Segundo jugador',
      submit: 'Comparar',
    },
    self: {
      title: 'Compararme con…',
      label: 'Usuario o link de otro jugador',
      placeholder: 'Otro jugador',
      submit: 'Comparar',
    },
    vs: 'vs',
    swap: (first: string, second: string) => `Ver a ${second} frente a ${first}`,
    skills: 'Habilidades',
    gaps: 'Diferencia por eje',
    radar: (first: string, second: string, a: string, b: string) =>
      `${first}: ${a}. ${second}: ${b}.`,
    gap({ axis, diff }: AxisGap, f: Format, first: string, second: string): string {
      if (diff === null) return 'Sin datos para comparar';
      const n = Math.abs(diff);
      const more = diff > 0;
      switch (axis) {
        case 'aim':
        case 'speed':
          return diff === 0
            ? `El ${axis} pesa lo mismo en los dos`
            : `El ${axis} pesa ${f.integer(n)} ${n === 1 ? 'punto' : 'puntos'} ${more ? 'más' : 'menos'} en ${first} que en ${second}`;
        case 'accuracy':
          return diff === 0
            ? 'Tienen la misma precisión'
            : `${first} tiene ${f.decimal(n, 1)} puntos ${more ? 'más' : 'menos'} de precisión que ${second}`;
        case 'bpm':
          return diff === 0
            ? 'Juegan al mismo BPM'
            : `${first} juega ${f.bpm(n)} más ${more ? 'rápido' : 'lento'} que ${second}`;
        case 'stamina':
          return diff === 0
            ? 'Sus mapas duran lo mismo'
            : `Los mapas de ${first} duran ${f.duration(n)} ${more ? 'más' : 'menos'} que los de ${second}`;
      }
    },
    ranges: 'Rangos comparados',
    maps: {
      title: (first: string, second: string) => `Mapas de ${second} que ${first} no ha jugado`,
      sentence: (first: string, second: string) =>
        `Del top de ${second}, los sets que no están entre los más jugados de ${first}; primero los que mejor encajan en el rango de estrellas, BPM y duración de ${first}. El pp es el de la play de ${second}.`,
      position: (n: number) => `#${n} en su top`,
      empty: (first: string, second: string) =>
        `${first} ya jugó todos los mapas del top de ${second}.`,
      loading: (first: string) =>
        `Revisando los mapas más jugados de ${first}. La primera vez tarda unos segundos.`,
      unavailable: {
        title: 'No pudimos armar la lista',
        text: 'osu! no respondió a tiempo. Intenta de nuevo en unos minutos.',
      },
    },
    same: {
      title: 'Es el mismo jugador',
      text: 'Una comparación necesita dos jugadores distintos.',
    },
    notFound: (name: string) => `No encontramos a ${name}`,
    footer: 'Compara jugadores en osu!path',
  },
  card: {
    playerCard: 'Carta de jugador',
    bestPlay: 'Mejor play',
    starsWithMods: 'Estrellas con mods',
    bpm: 'BPM efectivo',
    aimSpeed: 'Aim / Speed',
    noSpeedChip: 'Sin mods',
    findYourPath: 'Encuentra tu ruta en osu!path',
    alt: 'Carta de jugador de osu!path',
    bannerTitle: 'Descubre qué mapa jugar para subir tu pp',
    notFound: 'Ese jugador no tiene carta.',
    unavailable: 'osu! no responde. Intenta de nuevo en unos minutos.',
  },
  errors: {
    notFoundTitle: 'Página no encontrada',
    notFound: 'Esta página no existe',
    notFoundText: 'Puede que el enlace esté mal escrito o que la página se haya movido.',
    goHome: 'Ir al inicio',
    title: 'Algo salió mal',
    text: 'No pudimos cargar esta página. Intenta de nuevo en unos segundos.',
    textWithCode: (code: string) =>
      `No pudimos cargar esta página. Intenta de nuevo; si sigue fallando, comparte este código: ${code}.`,
    retry: 'Intentar de nuevo',
  },
};

export type Dictionary = typeof es;
