// Derives every frame-level event (segments, subtitle beats, impacts, sfx) from
// src/script.ts. Components read this instead of hard-coding times.
import {script, type Round} from './script';

const T = script.timing;

export type SegmentType = 'hook' | 'intro' | 'round' | 'final' | 'outro';
export type Segment = {
  type: SegmentType;
  start: number;
  duration: number;
  /** 0-based round index for 'round' (0..3) and 'final' (4). */
  roundIndex: number;
  round?: Round;
  color: string;
};

/** Local beat frames inside a normal round. */
export const RB = {
  banner: 0,
  bannerOut: 32,
  enter: 4,
  line1: 10,
  line2: 34,
  typeStart: 28,
  throwAt: 58,
  impact: 74,
  result: 76,
  explain: 82,
  comeback: 92,
  toShelf: 112,
} as const;

/** Local beat frames inside the final round. */
export const FB = {
  banner: 0,
  bannerOut: 32,
  enter: 4,
  line1: 10,
  line2: 36,
  line3: 66,
  typeStart: 30,
  throwAt: 62,
  impact: 92,
  result: 94,
  explain: 100,
  drain: 96,
  comeback: 108,
} as const;

/** Local beat frames inside the intro. */
export const IB = {
  titleOut: 0,
  panelIn: 2,
  typeStart: 6,
  result: 20,
  explain: 25,
  teaser: 30,
  line1: 0,
  line2: 30,
} as const;

/** Local beat frames inside the outro. */
export const OB = {
  line: 0,
  reset: 22,
  resetLen: 16,
} as const;

/** Characters typed per frame. */
export const TYPE_SPEED = 1;

const build = (): Segment[] => {
  const segs: Segment[] = [];
  let t = 0;
  const push = (s: Omit<Segment, 'start'>) => {
    segs.push({...s, start: t});
    t += s.duration;
  };
  push({type: 'hook', duration: T.hook, roundIndex: -1, color: script.boss.color});
  push({type: 'intro', duration: T.intro, roundIndex: -1, color: script.boss.color});
  script.rounds.forEach((round, i) =>
    push({type: 'round', duration: T.round, roundIndex: i, round, color: round.color}),
  );
  push({
    type: 'final',
    duration: T.final,
    roundIndex: script.rounds.length,
    round: script.hero,
    color: script.hero.color,
  });
  push({type: 'outro', duration: T.outro, roundIndex: -1, color: script.hero.color});
  return segs;
};

export const SEGMENTS = build();
export const TOTAL_FRAMES = SEGMENTS.reduce((a, s) => a + s.duration, 0);
export const TOTAL_ROUNDS = script.rounds.length + 1;

if (TOTAL_FRAMES > 34 * script.fps) {
  throw new Error(`Short is ${TOTAL_FRAMES / script.fps}s, over the 34s hard cap`);
}

export const seg = (type: SegmentType, roundIndex = -1) =>
  SEGMENTS.find((s) => s.type === type && (roundIndex < 0 || s.roundIndex === roundIndex))!;

export const getSegment = (frame: number) => {
  const f = Math.max(0, Math.min(frame, TOTAL_FRAMES - 1));
  const s = SEGMENTS.find((x) => f >= x.start && f < x.start + x.duration)!;
  return {seg: s, local: f - s.start};
};

// ── Subtitle beats ───────────────────────────────────────────────────────────
export type Beat = {text: string; speaker: string; from: number; to: number; who: 'boss' | 'challenger'};

const buildBeats = (): Beat[] => {
  const beats: Beat[] = [];
  const intro = seg('intro');
  const introStarts = [IB.line1, IB.line2];
  script.boss.introLines.forEach((text, i) =>
    beats.push({
      text,
      speaker: script.boss.speaker,
      who: 'boss',
      from: intro.start + introStarts[i],
      to: intro.start + (introStarts[i + 1] ?? intro.duration),
    }),
  );

  SEGMENTS.filter((s) => s.type === 'round').forEach((s) => {
    const r = s.round!;
    const starts = [RB.line1, RB.line2];
    r.lines.forEach((text, i) =>
      beats.push({
        text,
        speaker: r.challenger.name.toUpperCase(),
        who: 'challenger',
        from: s.start + starts[i],
        to: s.start + (i === r.lines.length - 1 ? RB.impact : starts[i + 1]),
      }),
    );
    beats.push({
      text: r.comeback,
      speaker: script.boss.speaker,
      who: 'boss',
      from: s.start + RB.comeback,
      to: s.start + s.duration,
    });
  });

  const fin = seg('final');
  const fStarts = [FB.line1, FB.line2, FB.line3];
  script.hero.lines.forEach((text, i) =>
    beats.push({
      text,
      speaker: 'ISCLOSE',
      who: 'challenger',
      from: fin.start + fStarts[i],
      to: fin.start + (fStarts[i + 1] ?? FB.comeback),
    }),
  );
  beats.push({
    text: script.hero.comeback,
    speaker: script.boss.speaker,
    who: 'boss',
    from: fin.start + FB.comeback,
    to: fin.start + fin.duration,
  });

  const out = seg('outro');
  beats.push({
    text: script.outro.line,
    speaker: script.outro.speaker,
    who: 'challenger',
    from: out.start + OB.line,
    to: out.start + OB.reset + 6,
  });
  return beats;
};

export const BEATS = buildBeats();
export const beatAt = (frame: number) => BEATS.find((b) => frame >= b.from && frame < b.to);

// ── Impacts, flashes and sound cues ──────────────────────────────────────────
export type Impact = {frame: number; kind: 'block' | 'win'};
export const IMPACTS: Impact[] = [
  ...SEGMENTS.filter((s) => s.type === 'round').map((s) => ({frame: s.start + RB.impact, kind: 'block' as const})),
  {frame: seg('final').start + FB.impact, kind: 'win'},
];

export const SFX = {
  whoosh: SEGMENTS.filter((s) => s.type === 'round' || s.type === 'final').map((s) => s.start),
  hit: IMPACTS.filter((i) => i.kind === 'block').map((i) => i.frame),
  ding: IMPACTS.filter((i) => i.kind === 'win').map((i) => i.frame),
};
