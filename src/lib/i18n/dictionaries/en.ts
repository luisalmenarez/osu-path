import type { Format } from '@/lib/format';
import type { ListSentence, NextStep, NumberRange, PolishChip } from '@/lib/i18n/messages';

import type { Dictionary } from './es';

/*
 * Every text of the site in English, under /en: the same keys as es.ts, written the way an osu!
 * player would say it, not word for word.
 */

const below = (band: NumberRange, f: Format) =>
  `A bit below your zone (${f.starsRange(band.low, band.high)} with mods)`;

export const en: Dictionary = {
  site: {
    description: 'osu! maps for your style, for polishing your weak spots and for stealing pp.',
    footer:
      'osu!path is an open-source community project. Data from the public osu! API. Not affiliated with osu! or ppy.',
    language: 'Language',
    themeToLight: 'Switch to light theme',
    themeToDark: 'Switch to dark theme',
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
    by: (artist: string) => `by ${artist}`,
    mappedBy: 'Mapped by',
    openInOsu: 'View on osu!',
    back: 'All maps',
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
