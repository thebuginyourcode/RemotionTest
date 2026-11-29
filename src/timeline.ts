// Derives every frame-level event (segments, beats, subtitles, voice cues,
// impacts, sfx) from src/script.ts + the Kokoro clip durations in src/voice.json.
// Beat lengths follow the real speech, so editing a line re-times the video.
import {script, type Round} from './script.ts';
import {voiceLines} from './voiceLines.ts';
import voiceManifest from './voice.json' with {type: 'json'};

const FPS = script.fps;
export const TYPE_SPEED = 1; // characters typed per frame

type Manifest = Record<string, {file: string; frames: number; say: string}>;
const manifest = voiceManifest as Manifest;
const LINES = Object.fromEntries(voiceLines().map((l) => [l.id, l]));

/** Clip length in frames. Falls back to an estimate if `npm run voice` hasn't been run for a new line. */
export const voiceFrames = (id: string) => {
  const m = manifest[id];
  if (m && m.say === LINES[id]?.say) return m.frames;
  return Math.ceil(((LINES[id]?.say.length ?? 10) / 14) * FPS);
};
export const hasVoice = (id: string) => manifest[id]?.say === LINES[id]?.say;

const GAP = 3; // frames between consecutive lines

// ── Beat schedules (local frames) ───────────────────────────────────────────
export type IntroBeats = {titleOut: number; panelIn: number; typeStart: number; result: number; explain: number; teaser: number; lines: number[]};
export type RoundBeats = {
  banner: number;
  bannerOut: number;
  enter: number;
  lines: number[];
  linesEnd: number;
  typeStart: number;
  throwAt: number;
  impact: number;
  result: number;
  explain: number;
  drain: number;
  comeback: number;
  toShelf: number;
};
export type OutroBeats = {line: number; reset: number; resetLen: number};

const introBeats = (): {b: IntroBeats; duration: number} => {
  const l0 = 2;
  const l1 = l0 + voiceFrames('intro-0') + GAP;
  return {
    b: {titleOut: 0, panelIn: 2, typeStart: 6, result: 20, explain: 25, teaser: 30, lines: [l0, l1]},
    duration: Math.max(60, l1 + voiceFrames('intro-1') + 4),
  };
};

const roundBeats = (r: Round, idx: number): {b: RoundBeats; duration: number} => {
  const lines: number[] = [];
  let t = 10;
  r.lines.forEach((_, j) => {
    lines.push(t);
    t += voiceFrames(`r${idx}-${j}`) + GAP;
  });
  const linesEnd = t - GAP;
  const typeStart = 28;
  const typeEnd = typeStart + Math.ceil(r.code.length / TYPE_SPEED);
  const throwAt = Math.max(typeEnd + 3, linesEnd - 4, 54);
  const impact = throwAt + 14;
  const comeback = impact + 16;
  const toShelf = Math.max(comeback + voiceFrames(`r${idx}-c`), comeback + 18);
  return {
    b: {banner: 0, bannerOut: 32, enter: 4, lines, linesEnd, typeStart, throwAt, impact, result: impact + 2, explain: impact + 8, drain: impact + 2, comeback, toShelf},
    duration: toShelf + 20,
  };
};

const finalBeats = (r: Round): {b: RoundBeats; duration: number} => {
  const lines: number[] = [];
  let t = 10;
  r.lines.forEach((_, j) => {
    lines.push(t);
    t += voiceFrames(`final-${j}`) + GAP;
  });
  const linesEnd = t - GAP;
  const typeStart = 30;
  const typeEnd = typeStart + Math.ceil(r.code.length / TYPE_SPEED);
  // The beam fires during the last line; TRUE lands as the line ends.
  const throwAt = Math.max(typeEnd + 4, lines[lines.length - 1]);
  const impact = Math.max(throwAt + 22, linesEnd + 2);
  const comeback = impact + 14;
  return {
    b: {banner: 0, bannerOut: 32, enter: 4, lines, linesEnd, typeStart, throwAt, impact, result: impact + 2, explain: impact + 8, drain: impact + 4, comeback, toShelf: 1e9},
    duration: comeback + Math.max(voiceFrames('final-c') + 14, 28),
  };
};

const outroBeats = (): {b: OutroBeats; duration: number} => {
  const reset = Math.max(22, voiceFrames('outro') + 2);
  return {b: {line: 0, reset, resetLen: 16}, duration: reset + 26};
};

// ── Segments ────────────────────────────────────────────────────────────────
export type SegmentType = 'hook' | 'intro' | 'round' | 'final' | 'outro';
export type Segment = {
  type: SegmentType;
  start: number;
  duration: number;
  /** 0-based round index for 'round' (0..3) and 'final' (4). */
  roundIndex: number;
  round?: Round;
  color: string;
  /** Round/final beats (local frames). */
  b: RoundBeats;
};

const NO_BEATS: RoundBeats = {banner: 0, bannerOut: 0, enter: 0, lines: [], linesEnd: 0, typeStart: 0, throwAt: 1e9, impact: 1e9, result: 1e9, explain: 1e9, drain: 1e9, comeback: 1e9, toShelf: 1e9};

const INTRO = introBeats();
const OUTRO = outroBeats();
export const IB = INTRO.b;
export const OB = OUTRO.b;

const build = (): Segment[] => {
  const segs: Segment[] = [];
  let t = 0;
  const push = (s: Omit<Segment, 'start'>) => {
    segs.push({...s, start: t});
    t += s.duration;
  };
  push({type: 'hook', duration: script.timing.hook, roundIndex: -1, color: script.boss.color, b: NO_BEATS});
  push({type: 'intro', duration: INTRO.duration, roundIndex: -1, color: script.boss.color, b: NO_BEATS});
  script.rounds.forEach((round, i) => {
    const {b, duration} = roundBeats(round, i);
    push({type: 'round', duration, roundIndex: i, round, color: round.color, b});
  });
  const fin = finalBeats(script.hero);
  push({type: 'final', duration: fin.duration, roundIndex: script.rounds.length, round: script.hero, color: script.hero.color, b: fin.b});
  // Pad the outro so the total is a multiple of the 30-frame idle cycle → seamless loop.
  const pad = (30 - ((t + OUTRO.duration) % 30)) % 30;
  push({type: 'outro', duration: OUTRO.duration + pad, roundIndex: -1, color: script.hero.color, b: NO_BEATS});
  return segs;
};

export const SEGMENTS = build();
export const TOTAL_FRAMES = SEGMENTS.reduce((a, s) => a + s.duration, 0);
export const TOTAL_ROUNDS = script.rounds.length + 1;

if (TOTAL_FRAMES > 34 * FPS) {
  throw new Error(`Short is ${(TOTAL_FRAMES / FPS).toFixed(1)}s, over the 34s hard cap — shorten lines or speed up script.tts.speed`);
}

export const seg = (type: SegmentType, roundIndex = -1) =>
  SEGMENTS.find((s) => s.type === type && (roundIndex < 0 || s.roundIndex === roundIndex))!;

export const getSegment = (frame: number) => {
  const f = Math.max(0, Math.min(frame, TOTAL_FRAMES - 1));
  const s = SEGMENTS.find((x) => f >= x.start && f < x.start + x.duration)!;
  return {seg: s, local: f - s.start};
};

// ── Subtitle beats + voice cues ─────────────────────────────────────────────
export type Beat = {text: string; speaker: string; from: number; to: number; who: 'boss' | 'challenger'; voiceId: string};

const buildBeats = (): Beat[] => {
  const beats: Beat[] = [];
  const intro = seg('intro');
  script.boss.introLines.forEach((text, i) =>
    beats.push({
      text,
      speaker: script.boss.speaker,
      who: 'boss',
      voiceId: `intro-${i}`,
      from: intro.start + IB.lines[i],
      to: intro.start + (IB.lines[i + 1] ?? intro.duration),
    }),
  );

  SEGMENTS.filter((s) => s.type === 'round' || s.type === 'final').forEach((s) => {
    const r = s.round!;
    const isFinal = s.type === 'final';
    const prefix = isFinal ? 'final' : `r${s.roundIndex}`;
    const speaker = isFinal ? 'ISCLOSE' : r.challenger.name.toUpperCase();
    r.lines.forEach((text, i) =>
      beats.push({
        text,
        speaker,
        who: 'challenger',
        voiceId: `${prefix}-${i}`,
        from: s.start + s.b.lines[i],
        to: s.start + (s.b.lines[i + 1] ?? (isFinal ? s.b.comeback : s.b.impact)),
      }),
    );
    beats.push({
      text: r.comeback,
      speaker: script.boss.speaker,
      who: 'boss',
      voiceId: `${prefix}-c`,
      from: s.start + s.b.comeback,
      to: s.start + s.duration,
    });
  });

  const out = seg('outro');
  beats.push({
    text: script.outro.line,
    speaker: script.outro.speaker,
    who: 'challenger',
    voiceId: 'outro',
    from: out.start + OB.line,
    to: out.start + OB.reset + 6,
  });
  return beats;
};

export const BEATS = buildBeats();
export const beatAt = (frame: number) => BEATS.find((b) => frame >= b.from && frame < b.to);

/** Voice clips to play: subtitle beats plus the hook line (no subtitle; the stickers carry it). */
export const VOICE_CUES: {id: string; from: number; file: string | null}[] = [
  {id: 'hook', from: 4},
  ...BEATS.map((b) => ({id: b.voiceId, from: b.from})),
].map((c) => ({...c, file: hasVoice(c.id) ? manifest[c.id].file : null}));

/** Whether `who` is actually speaking (voice clip still playing) at a frame. */
export const speakingAt = (frame: number, who: 'boss' | 'challenger') => {
  if (who === 'boss' && frame >= 4 && frame < 4 + voiceFrames('hook')) return {from: 4};
  const b = beatAt(frame);
  if (!b || b.who !== who) return null;
  return frame < b.from + voiceFrames(b.voiceId) ? {from: b.from} : null;
};

// ── Impacts, flashes and sound cues ─────────────────────────────────────────
export type Impact = {frame: number; kind: 'block' | 'win'};
export const IMPACTS: Impact[] = SEGMENTS.filter((s) => s.type === 'round' || s.type === 'final').map((s) => ({
  frame: s.start + s.b.impact,
  kind: s.type === 'final' ? ('win' as const) : ('block' as const),
}));

export const SFX = {
  whoosh: SEGMENTS.filter((s) => s.type === 'round' || s.type === 'final').map((s) => s.start),
  hit: IMPACTS.filter((i) => i.kind === 'block').map((i) => i.frame),
  ding: IMPACTS.filter((i) => i.kind === 'win').map((i) => i.frame),
};

/** Beats for a segment; the outro reuses the final round's (for the lingering TRUE stamp). */
export const beatsOf = (s: Segment) => (s.type === 'outro' ? seg('final').b : s.b);
