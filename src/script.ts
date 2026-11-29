// ─────────────────────────────────────────────────────────────────────────────
// EPISODE SCRIPT — the only file you need to change for a new episode.
//
// Everything on screen (title, cast, lines, code, results, colors, timing)
// comes from here. Run `npm run verify` after editing: it executes every
// `code` snippet in Python and checks it prints exactly what `result` says.
// ─────────────────────────────────────────────────────────────────────────────

export type Expression = 'smug' | 'shocked' | 'happy' | 'defeated';

/** How a character's body is drawn from its own glyph. */
export type CharacterKind =
  | 'blob' // rounded blob body with the glyph printed on its belly
  | 'glyph' // the glyph itself is the body (Σ, ×10, ≈ …)
  | 'quote'; // the word wrapped in giant quote marks

/** The visual effect used when a challenger throws its code snippet. */
export type AttackKind =
  | 'shot' // snippet flies in an arc like a fireball
  | 'tornado' // tokens spin up in a whirlwind
  | 'lasso' // giant quote marks squeeze the boss
  | 'grow' // growth ray pumps the boss up
  | 'beam'; // scanning beam (the hero's winning move)

export type CharacterDef = {
  /** Name shown in banners, HUD and subtitle speaker tag. */
  name: string;
  kind: CharacterKind;
  /** Text the body is built from. */
  glyph: string;
  /** Font size of the glyph body inside the 360×400 character box. */
  glyphSize: number;
  /** Small label on a badge under the glyph (optional). */
  badge?: string;
  color: string;
  accessory?: 'monocle';
  /** Kokoro voice id (see `npm run voice -- --list`). */
  voice: string;
};

export type Round = {
  challenger: CharacterDef;
  /** Special-move name, shouted when the snippet is thrown. */
  move: string;
  attack: AttackKind;
  /** Tokens used by the attack effect (e.g. the list that spins in the tornado). */
  attackTokens?: string[];
  /** Python expression, typed on screen and checked by `npm run verify`. */
  code: string;
  /** The comment shown after the code. Must be `# ` + Python's repr of the result. */
  result: string;
  /** Short yellow explanation under the result. */
  explain: string;
  /** Background color of the round. */
  color: string;
  /** Challenger subtitle beats (1–4 words each). */
  lines: string[];
  /** Boss reply after the hit. */
  comeback: string;
};

export const script = {
  topic: 'Why 0.1 + 0.2 == 0.3 is False in Python',
  fps: 30,

  /** Frame-1 sticker title, one sticker per line. */
  title: ['WHY PYTHON SAYS', '0.1 + 0.2 == 0.3', 'FALSE?!'],
  teaser: 'WAIT FOR #5 👀',

  /** Imports needed to run the snippets (used by `npm run verify`). */
  pythonPrelude: 'import math',

  boss: {
    name: '0.1+0.2',
    speaker: 'BOSS',
    voice: 'am_onyx',
    /** Spoken over the frame-1 title stickers (no subtitle, the stickers carry it). */
    hookLine: 'Why is this FALSE?!',
    color: '#8B5CF6',
    /** Hidden real value — flashed on the boss's shield whenever it blocks. */
    hiddenValue: '0.30000000000000004',
    introCode: '0.1 + 0.2',
    introResult: '# 0.30000000000000004',
    introExplain: 'NOT QUITE 0.3…',
    introLines: ["I'M NOT 0.3.", 'COME AT ME.'],
    defeatLine: 'FOUND ME?!',
    /** What the hidden value becomes after the hero's beam. */
    defeatedValue: '0.3 ≈ 0.3',
  },

  rounds: [
    {
      challenger: {name: '0.3', kind: 'blob', glyph: '0.3', glyphSize: 120, color: '#FF8A1F', voice: 'am_puck'},
      move: 'DIRECT HIT!',
      attack: 'shot',
      code: '0.1 + 0.2 == 0.3',
      result: '# False',
      explain: "0.1 & 0.2 AREN'T EXACT IN BINARY",
      color: '#FF8A1F',
      lines: ['STRAIGHT ==!', 'TAKE THIS!'],
      comeback: 'NOPE.',
    },
    {
      challenger: {name: 'sum()', kind: 'glyph', glyph: 'Σ', glyphSize: 300, badge: 'sum()', color: '#14C8B8', voice: 'af_nova'},
      move: 'SUM STORM!',
      attack: 'tornado',
      attackTokens: ['[', '0.1', ',', '0.2', ']'],
      code: 'sum([0.1, 0.2]) == 0.3',
      result: '# False',
      explain: 'SAME FLOAT ERROR',
      color: '#14C8B8',
      lines: ['SUM IT UP!', 'SPIN!'],
      comeback: 'NOPE.',
    },
    {
      challenger: {name: 'str()', kind: 'quote', glyph: 'str', glyphSize: 130, color: '#FF4FA3', voice: 'af_bella'},
      move: 'STRING SLAM!',
      attack: 'lasso',
      code: 'str(0.1 + 0.2) == "0.3"',
      result: '# False',
      explain: 'STR SHOWS ALL 17 DIGITS',
      color: '#FF4FA3',
      lines: ['TURN IT TO TEXT!', 'GOTCHA!'],
      comeback: 'NOPE.',
    },
    {
      challenger: {name: '×10', kind: 'glyph', glyph: '×10', glyphSize: 170, color: '#2F8CFF', voice: 'am_echo'},
      move: 'SCALE UP!',
      attack: 'grow',
      code: '(0.1 + 0.2) * 10 == 3',
      result: '# False',
      explain: 'ERROR SCALES TOO: 3.0000000000000004',
      color: '#2F8CFF',
      lines: ['MAKE IT BIGGER!', '×10!'],
      comeback: 'NOPE.',
    },
  ] satisfies Round[],

  /** Final round: the correct fix. */
  hero: {
    challenger: {
      name: 'math.isclose',
      kind: 'glyph',
      glyph: '≈',
      glyphSize: 300,
      badge: 'isclose()',
      color: '#2ED15B',
      accessory: 'monocle',
      voice: 'bm_fable',
    },
    move: 'TOLERANCE BEAM!',
    attack: 'beam',
    code: 'math.isclose(0.1 + 0.2, 0.3)',
    result: '# True',
    explain: 'CLOSE ENOUGH = EQUAL',
    color: '#2ED15B',
    lines: ["DON'T USE ==.", "CHECK IF IT'S CLOSE.", 'TINY ERROR? FINE.'],
    comeback: 'FOUND ME?!',
  } satisfies Round,

  outro: {
    line: 'FLOATS? USE ISCLOSE.',
    speaker: 'ISCLOSE',
  },

  /**
   * Kokoro text-to-speech. `npm run voice` turns every subtitle line into
   * public/voice/*.wav; beat lengths then follow the real clip durations.
   */
  tts: {
    speed: 1.25,
    /** How symbols are read aloud. Subtitles keep the original text. */
    pronounce: [
      ['==', ' double equals '],
      ['×10', 'times ten'],
      ['×', 'times'],
      ['0.3', 'zero point three'],
      ['isclose', 'is close'],
      ['str()', 'stir'],
    ] as [string, string][],
  },

  /** Hook length in frames (30 fps). Everything else is sized from the voice clips. Total must stay ≤ 34 s. */
  timing: {
    hook: 60,
  },

  colors: {
    outline: '#1A1033',
    ink: '#1A1033',
    red: '#FF3B3B',
    yellow: '#FFD23F',
    white: '#FFFFFF',
    codeBg: '#151028',
  },
};

export type Script = typeof script;
