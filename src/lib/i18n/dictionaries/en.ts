import type { Format } from '@/lib/format';
import type {
  AxisGap,
  ListSentence,
  NextStep,
  NumberRange,
  PolishChip,
  ReplayReason,
} from '@/lib/i18n/messages';

import type { Dictionary } from './es';

/*
 * Every text of the site in English, under /en: the same keys as es.ts, written the way an osu!
 * player would say it, not word for word.
 */

const below = (band: NumberRange, f: Format) =>
  `A bit below your zone (${f.starsRange(band.low, band.high)} with mods)`;

const missCount = (count: number) => (count === 1 ? '1 miss' : `${count} misses`);

export const en: Dictionary = {
  site: {
    homeTitle: 'osu!path · Which osu! maps to play next',
    description: 'osu! maps for your style, for polishing your weak spots and for stealing pp.',
    footer:
      'osu!path is an open-source community project. Data from the public osu! API. Not affiliated with osu! or ppy.',
    language: 'Language',
    themeToLight: 'Switch to light theme',
    themeToDark: 'Switch to dark theme',
    newTab: '(opens in a new tab)',
  },
  nav: {
    home: 'Home',
    breadcrumb: 'Breadcrumb',
    tabs: (name: string) => `${name}'s pages`,
    summary: 'Summary',
    nearby: 'Nearby and goal',
    recent: 'Recent',
    progress: 'Progress',
    practice: 'Practice',
    compare: 'Compare',
  },
  me: {
    thisIsMe: 'This is me',
    itsYou: "That's you",
    menu: 'My profile',
    profile: 'My profile',
    nearby: 'Nearby and goal',
    compare: 'Compare me with…',
    forget: 'Stop being this player',
  },
  home: {
    howItWorks: 'How it works',
    badge: 'For osu!standard players',
    title: 'Find out which maps will ',
    titleHighlight: 'gain you pp',
    intro:
      'We read your profile, figure out how you play and hand you new maps: ones that fit your style, ones to polish your weak spots, and the ones players ranked near you are farming.',
    linkHint: 'You can also paste your profile link.',
    tryWith: 'Or try',
    steps: [
      {
        title: 'We read your top 100',
        text: "Your best plays show whether you're a DT or nomod player, which star ratings and BPMs you play well, and whether you lean on aim or speed.",
      },
      {
        title: 'We look at players near you',
        text: "We go through the tops of the players right above you in your country's ranking and pick out the maps you haven't played.",
      },
      {
        title: 'You get your path',
        text: 'Three lists with the exact difficulty and mods: maps for your style, maps to polish your weak spots, and maps to steal pp from.',
      },
    ],
  },
  search: {
    label: 'Enter your osu! username',
    placeholder: 'osu! username',
    submit: 'Show my path',
    headerLabel: 'Search for a player',
    headerPlaceholder: 'Look up another player',
  },
  style: { dt: 'DT player', nomod: 'Nomod player', mixed: 'Mixed' },
  player: {
    fallbackTitle: 'Player',
    metaDescription: (style: string, pp: string) =>
      `${style} at ${pp}. Their card, plus maps for their style, maps to polish and maps to steal pp on osu!path.`,
    loading: 'Loading the profile…',
    notFound: {
      title: "We couldn't find that player",
      text: 'Check how the osu! username is spelled, or paste their profile link.',
    },
    unavailable: {
      title: "osu! isn't responding",
      text: "We couldn't reach the osu! API. Try again in a few minutes.",
    },
    fewScores: {
      title: 'Not enough plays yet',
      text: (name: string) =>
        `${name} needs at least 10 scores in their top before we can read their style.`,
    },
    profile: 'Your profile',
    skills: 'Your skills',
    nextStep: 'Your next step',
    nextStepLink: 'See maps to polish',
    ranges: { stars: 'Stars with mods', bpm: 'Effective BPM', length: 'Length' },
    ceiling: 'Your ceiling',
    top10: (stars: string) => `Top 10: ${stars} with mods`,
    topPlays: 'Your top plays',
    showMore: (count: number) => `Show more (${count})`,
    showLess: 'Show less',
    by: (artist: string) => `by ${artist}`,
    grade: (name: string) => `Grade ${name}`,
    grades: {
      XH: 'silver SS',
      X: 'SS',
      SH: 'silver S',
      S: 'S',
      A: 'A',
      B: 'B',
      C: 'C',
      D: 'D',
      F: 'F',
    },
    weighted: "What it adds to your total pp: the play's pp times its weight in your top",
    estimatedStars:
      'Estimated stars: osu!path measures the difficulty with mods of your 10 best plays and estimates the rest from them',
    estimated: 'estimated',
    performance: 'Performance',
    countryRank: (country: string) => `${country} rank`,
    globalRank: 'Global rank',
    accuracy: 'Accuracy',
    playStyle: 'Play style',
    styleBars: { dt: 'DT / NC', hd: 'HD', noSpeed: 'No speed mods', hr: 'HR' },
    download: 'Download my card',
    share: 'Share',
    shareTitle: (name: string) => `${name} on osu!path`,
    linkCopied: 'Link copied',
    linkFailed: "Couldn't copy the link",
    tapAgain: 'Tap again to share',
  },
  radar: {
    axes: { aim: 'Aim', speed: 'Speed', accuracy: 'Accuracy', bpm: 'BPM', stamina: 'Stamina' },
    description: (v: Record<'aim' | 'speed' | 'accuracy' | 'bpm' | 'stamina', string>) =>
      `Radar: aim ${v.aim}, speed ${v.speed}, accuracy ${v.accuracy}, BPM ${v.bpm}, stamina on ${v.stamina} maps`,
  },
  nextStep: {
    title: {
      speed: 'Work on your speed',
      aim: 'Work on your aim',
      stamina: 'Take on longer maps',
    },
    reason({ key, values }: NextStep, f: Format): string {
      const [mine, theirs] = f.shares([values.aim, values.reference]);
      const range = values.stars ? ` (${f.starsRange(values.stars.low, values.stars.high)})` : '';
      if (key === 'stamina') {
        return `Aim is ${mine} of the difficulty in your plays, on par with the ${theirs} in maps of your range${range}: your next step is holding your level on longer maps.`;
      }
      return `Aim is ${mine} of the difficulty in your plays; in maps of your range${range}, it's ${theirs}. Your ${key} is falling behind: maps that ask for more ${key} are your next jump.`;
    },
  },
  lists: {
    title: 'Maps for you',
    tablist: 'Map lists',
    names: { estilo: 'For your style', pulir: 'To polish', robar: 'Steal pp' },
    loading: "We're reading the tops of players near you. The first time takes a few seconds.",
    empty:
      'No maps for this list yet. Come back after a few sessions: the tops of nearby players keep changing.',
    noNearby: {
      title: 'No one above you in your country',
      text: 'The lists come from the tops of the players right above you in your country ranking.',
    },
    unavailable: {
      title: "We couldn't build your lists",
      text: "osu! didn't answer in time. Try again in a few minutes.",
    },
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: "Couldn't copy it: select it and copy it by hand.",
    withMods: (stars: string) => `${stars} with mods`,
    holders: (n: number) => `In ${n} ${n === 1 ? 'top' : 'tops'}`,
    polishChip({ key, values }: PolishChip, f: Format): string {
      if (key === 'length') return `${f.duration(values.seconds)} long`;
      const [share = ''] = f.shares([values.share, values.reference]);
      return `${values.skill === 'aim' ? 'Aim' : 'Speed'} ${share}`;
    },
    sentence({ key, values: v }: ListSentence, f: Format): string {
      switch (key) {
        case 'style': {
          const kind = { dt: 'DT maps', nomod: 'nomod maps', mixed: 'maps with any mods' };
          const zone = v.zone
            ? `: ${f.starsRange(v.zone.stars.low, v.zone.stars.high)} with mods, ${f.integer(v.zone.bpm.low)}–${f.integer(v.zone.bpm.high)} BPM and ${f.duration(v.zone.length.low)}–${f.duration(v.zone.length.high)}, with a little leeway`
            : '';
          return `New ${kind[v.style]} inside your comfort range${zone}. The pp is the median among the nearby players who have it.`;
        }
        case 'polishStamina':
          return `${below(v.band, f)} and longer than the median of your top (${f.duration(v.median)}), to hold your level for longer.`;
        case 'polishStaminaLoosened':
          return `${below(v.band, f)} and about as long as the median of your top (${f.duration(v.median)}) or longer: from ${f.duration(v.shortest)} to ${f.duration(v.longest)}, to hold your level for longer.`;
        case 'polishEmpty': {
          const [theirs] = f.shares([v.reference, v.reference]);
          return `${below(v.band, f)} with more ${v.skill} than maps of your range, where it's ${theirs} of the difficulty.`;
        }
        case 'polishMore': {
          const [top, theirs] = f.shares([v.most, v.reference]);
          return `${below(v.band, f)} with more ${v.skill} than maps of your range: there it's ${theirs} of the difficulty, and these maps go up to ${top}.`;
        }
        case 'polishLoosened': {
          const [from, to, theirs] = f.shares([v.least, v.most, v.reference]);
          return `${below(v.band, f)}, the ones asking for the most ${v.skill}: maps of your range put ${theirs} of the difficulty there, and these go from ${from} to ${to}.`;
        }
        case 'steal':
          return `From the tops of the ${v.nearby} players right above you in your country. They're worth more than your #50 play (${f.pp(v.ppToBeat)}) and go up to your ceiling + ${f.stars(v.reach, 1)}; the mods you play most come first.`;
      }
    },
  },
  maps: {
    nav: 'Maps',
    title: 'Explore maps',
    titleLead: 'Explore ',
    titleHighlight: 'maps',
    description:
      'osu! maps measured by osu!path: stars with mods, BPM, length, aim and speed, and how many player tops have them.',
    intro:
      'Every map osu!path measures while reading a profile lands here, with its stars with mods and the player tops it shows up in. Filter by your zone and open one to see its radar.',
    measured: (sets: number) => `${sets} sets measured`,
    filters: 'Filters',
    stars: 'Stars with mods',
    bpm: 'Effective BPM',
    length: 'Length',
    from: 'From',
    to: 'To',
    lengthHint: 'As m:ss, such as 1:30',
    mods: 'Mods',
    modOptions: { all: 'All', nm: 'No mods', dt: 'DT', hr: 'HR', hd: 'HD' },
    skill: 'Skill',
    skillOptions: { all: 'Any', aim: 'More aim', speed: 'More speed', long: 'Longer' },
    sort: 'Sort by',
    sortOptions: { popular: 'Popularity', stars: 'Stars', pp: 'pp' },
    apply: 'Apply filters',
    clear: 'Clear filters',
    count: (n: number) => `${n} ${n === 1 ? 'map' : 'maps'}`,
    results: 'Catalog maps',
    showMore: 'Show more maps',
    forMyLevel: 'For my level',
    levelOf: (name: string) => `With ${name}'s comfort range`,
    empty: {
      title: 'No map matches these filters',
      text: 'Try a wider range or drop a filter.',
    },
    unavailable: {
      title: 'The catalog is unavailable',
      text: "We couldn't read the maps. Try again in a few minutes.",
    },
  },
  map: {
    fallbackTitle: 'Map',
    metaDescription: (title: string, artist: string, creator: string | null, count: number) =>
      `${title} by ${artist}${creator ? `, mapped by ${creator}` : ''}: ${count === 1 ? '1 difficulty measured' : `${count} difficulties measured`} with stars with mods, BPM, aim, speed and the players who have it in their top.`,
    by: (artist: string) => `by ${artist}`,
    mappedBy: 'Mapped by',
    openInOsu: 'View on osu!',
    difficulties: 'Difficulties',
    withMods: 'with mods',
    radar: 'How it plays',
    radarAxes: { aim: 'Aim', speed: 'Speed', bpm: 'BPM', length: 'Length' },
    radarDescription: (v: Record<'aim' | 'speed' | 'bpm' | 'length', string>) =>
      `Map radar: aim ${v.aim}, speed ${v.speed}, ${v.bpm} BPM and ${v.length} long, on the scales of the player radar`,
    stars: 'Stars',
    pp: 'pp in tops',
    tops: 'In the tops',
    topsText: 'Players who have it in their top, measured by osu!path, with the pp of their play.',
    topsEmpty: 'No measured top has it yet.',
    notFound: {
      title: "We don't have this map yet",
      text: "osu!path keeps the maps it measures while reading profiles. This one hasn't come up in any yet.",
    },
  },
  download: {
    one: 'Download',
    busy: 'Downloading…',
    done: 'Downloaded',
    direct: 'Direct link',
    all: (n: number) => `Download all (${n})`,
    allDone: 'All downloaded',
    hintFolder: "Pick a folder, for example osu!'s Songs folder.",
    hintZip: 'A .zip is saved at the end: unzip it and drag the .osz files into osu!.',
    cancel: 'Cancel',
    progress: (current: number, total: number, size: string) =>
      `Downloading ${current} of ${total} · ${size}`,
    inFolder: ({ saved, canceled }: { saved: number; canceled: boolean }) =>
      `${canceled ? 'Canceled' : 'Done'}: ${saved} ${saved === 1 ? 'map' : 'maps'} saved in the folder.`,
    fetched: ({ saved, canceled }: { saved: number; canceled: boolean }, size: string) =>
      `${canceled ? 'Canceled' : 'Done'}: ${saved} ${saved === 1 ? 'map' : 'maps'} downloaded (${size}).`,
    saveZip: (n: number) => `Save .zip (${n} ${n === 1 ? 'map' : 'maps'})`,
    saveZipPart: (part: number, parts: number, n: number) =>
      `Save .zip ${part} of ${parts} (${n} ${n === 1 ? 'map' : 'maps'})`,
    zipSaved: 'saved',
    zipName: (list: string, part: number, parts: number) =>
      `osu!path - ${list}${parts > 1 ? ` (${part} of ${parts})` : ''}.zip`,
    tooBig: (size: string, parts: number) =>
      `That's ${size}, over 500 MB: it's saved in ${parts} .zip files so the browser doesn't run out of memory.`,
    failed: (n: number) =>
      `${n} ${n === 1 ? "map couldn't" : "maps couldn't"} be downloaded from any mirror:`,
    failedList: "Maps that couldn't be downloaded",
    source:
      "The maps come from community mirrors. Double-click the .osz and it opens in osu!. Rather use the official source? The card opens the map's page on osu!, where you download it signed in.",
    phone: 'On a phone they download, but .osz files are imported in osu! on a computer.',
    terminal: 'Using the terminal?',
    terminalText:
      "The repo's script downloads the whole list and keeps its own log in .descargados.txt.",
  },
  ladder: {
    title: (name: string) => `${name} · Nearby and goal`,
    description: (name: string, country: string) =>
      `Where ${name} stands against the players of ${country} and how much pp their next goal takes.`,
    place: (country: string) => `Your place in ${country}`,
    loading: "Reading your country's ranking…",
    goal: 'Your goal',
    goalName: (rank: number, round: boolean, f: Format) =>
      rank === 1 ? 'Country #1' : round ? `Top ${f.integer(rank)}` : `Rank ${f.rank(rank)}`,
    realistic: 'Realistic goal',
    realisticNote: (pp: string) => `As far as 3 plays like your best (${pp}) take you.`,
    realisticFallback:
      "3 plays like your best don't pass anyone yet: this is your next round rank.",
    likeBest: (pp: string) => `With plays like your best (${pp})`,
    about: (n: string) => `about ${n}`,
    tooMany: 'not enough',
    missing: 'You need',
    goalAt: (rank: string, pp: string) => `Rank ${rank} has ${pp} today.`,
    progress: (share: string) => `You're at ${share} of the goal's pp`,
    reached: (rank: string) =>
      `You already have more pp than rank ${rank}: the country ranking updates once a day. Try a higher goal.`,
    goalUnavailable: "osu! doesn't have that rank in the ranking right now. Try another goal.",
    toReach: 'To get there',
    onePlay: 'With one play',
    threePlays: 'With three plays',
    each: 'each',
    pickGoal: 'Change the goal',
    customGoal: 'Another country rank',
    apply: 'Go',
    simulator: {
      title: 'Simulator',
      label: 'If you set a play worth',
      slider: "The play's pp",
      presets: 'Try',
      best: 'Your best play',
      forGoal: 'The one for the goal',
      gain: 'Your total pp goes up',
      total: (pp: string) => `to ${pp}`,
      near: "You'd land around rank",
      above: "You'd land at rank",
      orBetter: 'or higher',
      climb: (n: string) => `Up ${n} ${n === '1' ? 'rank' : 'ranks'}`,
      stay: 'Same rank',
      noGain: "That play doesn't make your top 100: your total pp stays the same.",
      note: "Weighted the osu! way: each play in your top counts 0.95 to the power of its position, and only the best 100 count. Bonus pp doesn't change.",
    },
    nearby: 'Players near you',
    nearbyNote: (n: number, country: string) =>
      `The ${n} players right above you in ${country}: their style, their radar and how much pp they're ahead.`,
    legend:
      'Radar: accuracy on top, BPM on the right and stamina on the left. The fill is the player; the line is you.',
    styleShort: { dt: 'DT', nomod: 'Nomod', mixed: 'Mixed' },
    you: 'You',
    ahead: (pp: string) => `${pp} ahead of you`,
    behind: (pp: string) => `${pp} behind you`,
    radar: (name: string, accuracy: string, bpm: string, length: string) =>
      `${name}'s radar: accuracy ${accuracy}, BPM ${bpm}, stamina on ${length} maps`,
    first: {
      title: "You're your country's #1",
      text: "There's no one above you: your next goal is in the global ranking.",
    },
    noRank: {
      title: 'No country rank yet',
      text: 'osu! ranks players who played in the last few months. Play a few rounds and come back.',
    },
    unavailable: {
      title: "We couldn't read the ranking",
      text: "osu! didn't answer in time. Try again in a few minutes.",
    },
  },
  progress: {
    title: (name: string) => `${name} · Progress`,
    description: (name: string) => `How ${name}'s pp and rank in osu! go up, day by day.`,
    heading: (name: string) => `${name}'s progress`,
    intro: 'A daily snapshot of their pp and rank in osu!.',
    stats: 'Progress at a glance',
    week: 'Last 7 days',
    month: 'Last 30 days',
    bestDay: 'Best day',
    streak: 'Streak',
    places: (places: number, global: boolean, country: string, f: Format) =>
      places === 0
        ? `Same rank ${global ? 'worldwide' : `in ${country}`}`
        : `${f.signed(places)} ${Math.abs(places) === 1 ? 'rank' : 'ranks'} ${global ? 'worldwide' : `in ${country}`}`,
    noPp: 'No two days of pp yet',
    noChange: 'No two days to compare yet',
    bestDayNone: 'No day with pp gained yet',
    streakDays: (days: number) => (days === 1 ? '1 day' : `${days} days`),
    streakNote: 'In a row, each with more pp than the day before',
    filters: 'What to show',
    range: { label: 'Range', '7d': '7 days', '30d': '30 days', todo: 'All' },
    scope: { label: 'Rank', country: (country: string) => `In ${country}`, global: 'Global' },
    ppChart: 'pp',
    rankChart: (global: boolean, country: string) =>
      global ? 'Global rank' : `Rank in ${country}`,
    goal: 'Realistic goal',
    explore: (chart: string) => `${chart}: go through the days with the arrow keys`,
    table: (chart: string) => `${chart}, day by day`,
    day: 'Day',
    empty: 'No days in this range.',
    oneDay: "There's a single day for now: the line shows up tomorrow.",
    seeded: (day: string) =>
      `Up to ${day} there's only the global rank: it comes from osu!'s 90-day history, which keeps neither pp nor country rank.`,
    howItWorks: (name: string) =>
      `We keep a snapshot of ${name} every day someone opens their profile. If it's you, tap "This is me" on your card and we'll take it every day.`,
    off: {
      title: 'The history is not available',
      text: 'This site runs without a database, so it keeps no daily snapshots.',
    },
    unavailable: {
      title: "We couldn't read the history",
      text: "The database didn't answer. Try again in a few minutes.",
    },
    card: {
      title: 'This week',
      link: 'See progress',
    },
  },
  recent: {
    title: (name: string) => `${name} · Recent`,
    description: (name: string) =>
      `${name}'s plays of the last 24 hours, failed ones too, and the maps worth replaying.`,
    loading: 'Reading your recent plays…',
    session: 'Your session',
    window: 'Last 24 hours · refreshed every 5 minutes',
    plays: 'Plays',
    passes: 'Passes',
    bestPp: 'Best pp',
    intoTop: 'Made your top',
    list: 'Your recent plays',
    replay: 'Worth replaying',
    replayIntro:
      "Maps that were almost yours: passed with 0 to 2 misses but below your top's accuracy, or failed near the end.",
    replayEmpty: 'Nothing to replay: no recent play came within a step.',
    misses: missCount,
    combo: (combo: string) => `${combo}x`,
    failedAt: (share: string) => `Failed at ${share}`,
    inTop: 'Made your top',
    reason: (reason: ReplayReason, f: Format) => {
      if (reason.key === 'nearEnd') {
        return `You failed at ${f.percent(reason.values.progress * 100)} of the map: it was almost yours`;
      }
      const { misses, accuracy, target, gain, pp } = reason.values;
      const played = `${missCount(misses)} and ${f.percent(accuracy * 100, 2)}`;
      const goal = f.percent(target * 100, 1);
      if (gain != null && gain >= 1) return `${played}: at ${goal} you\'d gain about ${f.pp(gain)}`;
      if (pp != null) return `${played}: at ${goal} the play would be worth about ${f.pp(pp)}`;
      return `${played}: your top averages ${goal}`;
    },
    empty: {
      title: 'No plays in the last 24 hours',
      text: (name: string) =>
        `${name} hasn\'t played osu!standard since yesterday. After a session, their plays show up here within minutes.`,
    },
    unavailable: {
      title: "osu! isn't answering",
      text: "We couldn't read the recent plays. Try again in a moment.",
    },
  },
  practice: {
    add: 'Practice',
    saved: 'Practicing',
    map: (title: string, version: string) => `${title} [${version}]`,
    needMe: 'To save maps to your practice list, first say who you are.',
    findMe: 'Find your profile and tap "This is me" on its card',
    title: (name: string) => `${name} · Practice`,
    description: (name: string) =>
      `The maps ${name} saved to practice, with their status: to play, playing or mastered.`,
    loading: 'Reading the practice list…',
    intro:
      'The maps you saved with "Practice", with their difficulty and mods. The status comes from your recent plays and your top: playing if you tried it in the last 24 hours, mastered with an A or better at your top\'s accuracy. You can change it by hand.',
    list: (name: string) => `${name}'s practice list`,
    statuses: { TO_PLAY: 'To play', PLAYING: 'Playing', MASTERED: 'Mastered' },
    auto: (status: string) => `Automatic: ${status}`,
    status: (map: string) => `Status of ${map}`,
    remove: (map: string) => `Remove ${map} from the list`,
    count: (count: number, status: string) => `${count} ${status.toLowerCase()}`,
    local: "The database isn't available: this list lives only in this browser.",
    downloadName: 'practice',
    empty: {
      title: 'Your list is empty',
      text: 'Tap "Practice" on any map (your lists, the catalog or "Worth replaying") and it shows up here.',
    },
    emptyOther: {
      title: 'No maps to practice',
      text: (name: string) => `${name} hasn\'t saved any maps to practice yet.`,
    },
    elsewhere: {
      title: 'This list lives in another browser',
      text: (name: string) =>
        `Without a database, ${name}\'s list is kept only in the browser where they said "This is me".`,
    },
  },
  compare: {
    headerLink: 'Compare',
    title: (first: string, second: string) => `${first} vs ${second}`,
    metaDescription: (first: string, second: string) =>
      `${first} vs ${second}: pp, skills, ranges and the maps of ${second} that ${first} hasn't played, on osu!path.`,
    fallbackTitle: 'Compare players',
    alt: 'Two osu!path player cards, facing each other',
    loading: 'Loading both players…',
    form: {
      title: 'Compare two players',
      intro:
        "Enter two osu! usernames: their skills side by side and the maps from the second one's top that the first one hasn't played.",
      first: 'First player',
      second: 'Second player',
      submit: 'Compare',
    },
    self: {
      title: 'Compare me with…',
      label: "Another player's username or link",
      placeholder: 'Another player',
      submit: 'Compare',
    },
    vs: 'vs',
    swap: (first: string, second: string) => `See ${second} vs ${first}`,
    skills: 'Skills',
    gaps: 'Gap by axis',
    radar: (first: string, second: string, a: string, b: string) =>
      `${first}: ${a}. ${second}: ${b}.`,
    gap({ axis, diff }: AxisGap, f: Format, first: string, second: string): string {
      if (diff === null) return 'No data to compare';
      const n = Math.abs(diff);
      const more = diff > 0;
      switch (axis) {
        case 'aim':
        case 'speed':
          return diff === 0
            ? `${axis === 'aim' ? 'Aim' : 'Speed'} weighs the same for both`
            : `${axis === 'aim' ? 'Aim' : 'Speed'} weighs ${f.integer(n)} ${n === 1 ? 'point' : 'points'} ${more ? 'more' : 'less'} for ${first} than for ${second}`;
        case 'accuracy':
          return diff === 0
            ? 'Same accuracy'
            : `${first}'s accuracy is ${f.decimal(n, 1)} points ${more ? 'higher' : 'lower'} than ${second}'s`;
        case 'bpm':
          return diff === 0
            ? 'Same BPM'
            : `${first} plays ${f.bpm(n)} ${more ? 'faster' : 'slower'} than ${second}`;
        case 'stamina':
          return diff === 0
            ? 'Their maps last the same'
            : `${first}'s maps are ${f.duration(n)} ${more ? 'longer' : 'shorter'} than ${second}'s`;
      }
    },
    ranges: 'Ranges side by side',
    maps: {
      title: (first: string, second: string) => `Maps from ${second} that ${first} hasn't played`,
      sentence: (first: string, second: string) =>
        `From ${second}'s top, the sets that aren't among ${first}'s most played; the ones that best fit ${first}'s stars, BPM and length first. The pp is from ${second}'s play.`,
      position: (n: number) => `#${n} in their top`,
      empty: (first: string, second: string) => `${first} has played every map in ${second}'s top.`,
      loading: (first: string) =>
        `Checking ${first}'s most played maps. The first time takes a few seconds.`,
      unavailable: {
        title: "We couldn't build the list",
        text: "osu! didn't answer in time. Try again in a few minutes.",
      },
    },
    same: {
      title: "That's the same player",
      text: 'A comparison needs two different players.',
    },
    notFound: (name: string) => `We couldn't find ${name}`,
    footer: 'Compare players on osu!path',
  },
  card: {
    playerCard: 'Player card',
    bestPlay: 'Best play',
    starsWithMods: 'Stars with mods',
    bpm: 'Effective BPM',
    aimSpeed: 'Aim / Speed',
    noSpeedChip: 'Nomod',
    findYourPath: 'Find your path on osu!path',
    alt: 'osu!path player card',
    bannerTitle: 'Find out which maps will gain you pp',
    notFound: "That player doesn't have a card.",
    unavailable: "osu! isn't responding. Try again in a few minutes.",
  },
  errors: {
    notFoundTitle: 'Page not found',
    notFound: "This page doesn't exist",
    notFoundText: 'The link may be mistyped, or the page may have moved.',
    goHome: 'Go home',
    title: 'Something went wrong',
    text: "We couldn't load this page. Try again in a few seconds.",
    textWithCode: (code: string) =>
      `We couldn't load this page. Try again; if it keeps failing, share this code: ${code}.`,
    retry: 'Try again',
  },
};
