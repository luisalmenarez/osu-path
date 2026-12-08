/*
 * What the rules say, as a key and its raw values: the dictionaries (dictionaries/es.ts and en.ts)
 * turn them into text with the language's format. Rules never write text themselves.
 */

export type NumberRange = { low: number; high: number };
export type StyleKind = 'dt' | 'nomod' | 'mixed';
export type Skill = 'aim' | 'speed' | 'stamina';

/** The next step: the skill is the key; the player's aim share against the maps of their range. */
export type NextStep = {
  key: Skill;
  values: { aim: number; reference: number; stars: NumberRange | null };
};

/** The sentence above each list. */
export type ListSentence =
  | {
      key: 'style';
      values: {
        style: StyleKind;
        zone: { stars: NumberRange; bpm: NumberRange; length: NumberRange } | null;
      };
    }
  | { key: 'polishStamina'; values: { band: NumberRange; median: number } }
  | {
      key: 'polishStaminaLoosened';
      values: { band: NumberRange; median: number; shortest: number; longest: number };
    }
  | { key: 'polishEmpty'; values: { band: NumberRange; skill: 'aim' | 'speed'; reference: number } }
  | {
      key: 'polishMore';
      values: { band: NumberRange; skill: 'aim' | 'speed'; most: number; reference: number };
    }
  | {
      key: 'polishLoosened';
      values: {
        band: NumberRange;
        skill: 'aim' | 'speed';
        least: number;
        most: number;
        reference: number;
      };
    }
  | { key: 'steal'; values: { nearby: number; ppToBeat: number; reach: number } };

/** The chip of a "Para pulir" map. */
export type PolishChip =
  | { key: 'share'; values: { skill: 'aim' | 'speed'; share: number; reference: number } }
  | { key: 'length'; values: { seconds: number } };

/** One axis of a comparison: the first player minus the second, rounded as it is written. */
export type AxisGap = {
  axis: 'aim' | 'speed' | 'accuracy' | 'bpm' | 'stamina';
  /** Points of share (aim, speed), points of accuracy, BPM or seconds; null without data. */
  diff: number | null;
};

/** Why a map of the last 24 hours is worth replaying (features/profile/recent.ts). */
export type ReplayReason =
  | {
      key: 'accuracy';
      /** current: what the play is worth; pp: what it would be worth at target (both null: unranked). */
      values: {
        misses: number;
        accuracy: number;
        target: number;
        current: number | null;
        pp: number | null;
      };
    }
  | { key: 'nearEnd'; values: { progress: number } };
