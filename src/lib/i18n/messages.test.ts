import { describe, expect, it } from 'vitest';

import { getDictionary } from './dictionaries';
import type { AxisGap, ListSentence, NextStep } from './messages';

const es = getDictionary('es');
const en = getDictionary('en');
const RANGE = { low: 4.8, high: 5.3 };
const BAND = { low: 4, high: 4.6 };

describe('next step', () => {
  const speed: NextStep = { key: 'speed', values: { aim: 0.66, reference: 0.621, stars: RANGE } };
  const even: NextStep = { key: 'stamina', values: { aim: 0.62, reference: 0.621, stars: RANGE } };

  it('reads in Spanish', () => {
    expect(es.t.nextStep.title.speed).toBe('Sube tu speed');
    expect(es.t.nextStep.reason(speed, es.f)).toBe(
      'En tus plays el aim pesa el 66\u00a0% de la dificultad; en los mapas de tu rango (4,80–5,30★), el 62\u00a0%. Tu speed se queda atrás: los mapas que piden más speed te dan el siguiente salto.',
    );
    // 62,0 % and 62,1 %: the same whole, so one decimal.
    expect(es.t.nextStep.reason(even, es.f)).toBe(
      'En tus plays el aim pesa el 62,0\u00a0% de la dificultad, parejo con el 62,1\u00a0% de los mapas de tu rango (4,80–5,30★): el siguiente paso es sostener tu nivel en mapas más largos.',
    );
  });

  it('reads in English', () => {
    expect(en.t.nextStep.title.speed).toBe('Work on your speed');
    expect(en.t.nextStep.reason(speed, en.f)).toBe(
      "Aim is 66% of the difficulty in your plays; in maps of your range (4.80–5.30★), it's 62%. Your speed is falling behind: maps that ask for more speed are your next jump.",
    );
    expect(en.t.nextStep.reason({ ...even, values: { ...even.values, stars: null } }, en.f)).toBe(
      'Aim is 62.0% of the difficulty in your plays, on par with the 62.1% in maps of your range: your next step is holding your level on longer maps.',
    );
  });
});

describe('list sentences', () => {
  const reference = 1 - 0.621;
  const cases: [ListSentence, string, string][] = [
    [
      { key: 'polishMore', values: { band: BAND, skill: 'speed', most: 1 / 2.44, reference } },
      'Un poco por debajo de tu zona (4,00–4,60★ con mods) y con más speed que los mapas de tu rango: ahí es el 38\u00a0% de la dificultad, y estos mapas llegan al 41\u00a0%.',
      "A bit below your zone (4.00–4.60★ with mods) with more speed than maps of your range: there it's 38% of the difficulty, and these maps go up to 41%.",
    ],
    [
      {
        key: 'polishLoosened',
        values: { band: BAND, skill: 'speed', least: 0.35, most: 0.45, reference },
      },
      'Un poco por debajo de tu zona (4,00–4,60★ con mods), los que más speed piden: ahí los mapas de tu rango tienen el 38\u00a0% de la dificultad, y estos van del 35\u00a0% al 45\u00a0%.',
      'A bit below your zone (4.00–4.60★ with mods), the ones asking for the most speed: maps of your range put 38% of the difficulty there, and these go from 35% to 45%.',
    ],
    [
      {
        key: 'polishStaminaLoosened',
        values: { band: BAND, median: 50, shortest: 45, longest: 90 },
      },
      'Un poco por debajo de tu zona (4,00–4,60★ con mods) y de duración cercana o mayor que la mediana de tu top (0:50): van de 0:45 a 1:30, para sostener tu nivel más tiempo.',
      'A bit below your zone (4.00–4.60★ with mods) and about as long as the median of your top (0:50) or longer: from 0:45 to 1:30, to hold your level for longer.',
    ],
    [
      { key: 'steal', values: { nearby: 15, ppToBeat: 3106, reach: 0.3 } },
      'Del top de los 15 jugadores justo encima de ti en tu país. Dan más que tu play #50 (3.106\u00a0pp) y llegan hasta tu techo + 0,3★; primero los de los mods que más juegas.',
      "From the tops of the 15 players right above you in your country. They're worth more than your #50 play (3,106\u00a0pp) and go up to your ceiling + 0.3★; the mods you play most come first.",
    ],
    [
      {
        key: 'style',
        values: {
          style: 'dt',
          zone: { stars: RANGE, bpm: { low: 187, high: 198 }, length: { low: 35, high: 67 } },
        },
      },
      'Mapas nuevos DT dentro de tu rango cómodo: 4,80–5,30★ con mods, BPM 187–198 y 0:35–1:07, con un poco de margen. El pp es la mediana de los jugadores cercanos que lo tienen.',
      'New DT maps inside your comfort range: 4.80–5.30★ with mods, 187–198 BPM and 0:35–1:07, with a little leeway. The pp is the median among the nearby players who have it.',
    ],
  ];

  it.each(cases)('writes %j in both languages', (sentence, spanish, english) => {
    expect(es.t.lists.sentence(sentence, es.f)).toBe(spanish);
    expect(en.t.lists.sentence(sentence, en.f)).toBe(english);
  });
});

describe('chips', () => {
  it('shows the skill with one decimal only when it rounds like the reference', () => {
    const chip = {
      key: 'share',
      values: { skill: 'speed', share: 0.381, reference: 0.379 },
    } as const;
    expect(es.t.lists.polishChip(chip, es.f)).toBe('Speed 38,1\u00a0%');
    expect(en.t.lists.polishChip(chip, en.f)).toBe('Speed 38.1%');
    const length = { key: 'length', values: { seconds: 90 } } as const;
    expect([es.t.lists.polishChip(length, es.f), en.t.lists.polishChip(length, en.f)]).toEqual([
      'Dura 1:30',
      '1:30 long',
    ]);
    expect([es.t.lists.holders(1), en.t.lists.holders(3)]).toEqual(['En 1 top', 'In 3 tops']);
  });
});

describe('comparison gaps', () => {
  const GAPS: AxisGap[] = [
    { axis: 'speed', diff: -3 },
    { axis: 'aim', diff: 1 },
    { axis: 'accuracy', diff: -0.5 },
    { axis: 'bpm', diff: -32 },
    { axis: 'stamina', diff: 12 },
    { axis: 'aim', diff: 0 },
    { axis: 'bpm', diff: null },
  ];
  const sentences = ({ t, f }: typeof es) =>
    GAPS.map((gap) => t.compare.gap(gap, f, 'AlmeisZ', 'SCT_WyZN'));

  it('name both players in Spanish, never "tú"', () => {
    expect(sentences(es)).toEqual([
      'El speed pesa 3 puntos menos en AlmeisZ que en SCT_WyZN',
      'El aim pesa 1 punto más en AlmeisZ que en SCT_WyZN',
      'AlmeisZ tiene 0,5 puntos menos de precisión que SCT_WyZN',
      'AlmeisZ juega 32 BPM más lento que SCT_WyZN',
      'Los mapas de AlmeisZ duran 0:12 más que los de SCT_WyZN',
      'El aim pesa lo mismo en los dos',
      'Sin datos para comparar',
    ]);
    expect(es.t.compare.maps.title('AlmeisZ', 'SCT_WyZN')).toBe(
      'Mapas de SCT_WyZN que AlmeisZ no ha jugado',
    );
  });

  it('name both players in English, never "you"', () => {
    expect(sentences(en)).toEqual([
      'Speed weighs 3 points less for AlmeisZ than for SCT_WyZN',
      'Aim weighs 1 point more for AlmeisZ than for SCT_WyZN',
      "AlmeisZ's accuracy is 0.5 points lower than SCT_WyZN's",
      'AlmeisZ plays 32 BPM slower than SCT_WyZN',
      "AlmeisZ's maps are 0:12 longer than SCT_WyZN's",
      'Aim weighs the same for both',
      'No data to compare',
    ]);
    expect(en.t.compare.maps.title('AlmeisZ', 'SCT_WyZN')).toBe(
      "Maps from SCT_WyZN that AlmeisZ hasn't played",
    );
  });
});

describe('"Para repetir"', () => {
  const values = { misses: 0, accuracy: 0.9437, target: 0.977, current: 98.4, pp: 101.6 };
  const reason = { key: 'accuracy', values } as const;

  it('says the same thing in one shape: the pp now and at the top accuracy', () => {
    expect(es.t.recent.reason(reason, es.f)).toBe(
      '0 misses y 94,37 %: con 97,7 % pasaría de 98 a 102 pp',
    );
    expect(en.t.recent.reason(reason, en.f)).toBe(
      '0 misses and 94.37%: at 97.7% it would go from 98 to 102 pp',
    );
  });

  it('on an unranked map, without pp', () => {
    const unranked = { key: 'accuracy', values: { ...values, current: null, pp: null } } as const;
    expect(es.t.recent.reason(unranked, es.f)).toBe(
      '0 misses y 94,37 %: con 97,7 % igualaría tu top',
    );
  });
});
