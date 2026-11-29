// Virtual camera. Shots are generated from the beat schedule, so every episode
// gets coverage automatically. A shot frames a WORLD point at the screen anchor
// (480, 1000) — the centre of the safe zone's stage area — with zoom + roll.
import {SEGMENTS, TOTAL_FRAMES, IB, OB, voiceFrames} from './timeline';
import {FIGHT_BOSS, FIGHT_CHALLENGER, HOOK_BOSS, THROW_HAND, BOSS_CENTER} from './state';
import {clampI, glide, lerp, pop} from './theme';

export const ANCHOR = {x: 480, y: 1000};

export type Cam = {x: number; y: number; zoom: number; rot: number};
type Move = 'cut' | 'ease' | 'whip';
export type ShotKind =
  | 'wide'
  | 'bossPush'
  | 'bossDutch'
  | 'challengerClose'
  | 'lowTwoShot'
  | 'dollyHands'
  | 'track'
  | 'punch'
  | 'bossClose'
  | 'heroLow'
  | 'eyeClose';

type Shot = {from: number; to: number; kind: ShotKind; move: Move; ease?: number};

const WIDE: Cam = {x: ANCHOR.x, y: ANCHOR.y, zoom: 1, rot: 0};

// World points of interest.
const CH_FACE = {x: FIGHT_CHALLENGER.x, y: FIGHT_CHALLENGER.y - 200 * FIGHT_CHALLENGER.s};
const BOSS_FACE = {x: FIGHT_BOSS.x, y: FIGHT_BOSS.y - 262 * FIGHT_BOSS.s};
const HOOK_FACE = {x: HOOK_BOSS.x, y: HOOK_BOSS.y - 250 * HOOK_BOSS.s};

/** Camera framing for a shot, `t` = 0..1 progress through the shot. */
const frameShot = (kind: ShotKind, t: number): Cam => {
  switch (kind) {
    case 'wide':
      return WIDE;
    case 'bossPush':
      return {x: HOOK_FACE.x, y: lerp(ANCHOR.y, HOOK_FACE.y + 60, t), zoom: lerp(1.04, 1.25, t), rot: 0};
    case 'bossDutch':
      return {x: HOOK_FACE.x, y: HOOK_FACE.y + 40, zoom: 1.35 + 0.04 * t, rot: 5};
    case 'challengerClose':
      return {x: CH_FACE.x + 20, y: CH_FACE.y + 30, zoom: 1.6 + 0.05 * t, rot: 0};
    case 'lowTwoShot':
      return {x: 450, y: 1080, zoom: 1.15 + 0.04 * t, rot: -4};
    case 'dollyHands':
      return {x: lerp(330, 350, t), y: lerp(1070, 1085, t), zoom: lerp(1.25, 1.45, t), rot: lerp(0, 2, t)};
    case 'track':
      return {x: lerp(CH_FACE.x + 60, BOSS_FACE.x - 40, t), y: lerp(CH_FACE.y + 40, BOSS_FACE.y + 50, t), zoom: 1.35, rot: lerp(-2, 2, t)};
    case 'punch':
      return {x: BOSS_FACE.x, y: BOSS_FACE.y + 50, zoom: lerp(1.6, 1.45, Math.min(1, t * 2)), rot: lerp(6, 3, t)};
    case 'bossClose':
      return {x: BOSS_FACE.x, y: BOSS_FACE.y + 20, zoom: 1.6 + 0.04 * t, rot: -3};
    case 'heroLow':
      return {x: CH_FACE.x + 30, y: CH_FACE.y + 90, zoom: 1.5, rot: 4 - 2 * t};
    case 'eyeClose':
      return {x: BOSS_FACE.x, y: BOSS_FACE.y - 30, zoom: lerp(2.0, 2.25, t), rot: lerp(-4, 2, t)};
  }
};

const buildShots = (): Shot[] => {
  const shots: Shot[] = [];
  const add = (from: number, to: number, kind: ShotKind, move: Move, ease?: number) => {
    if (to > from) shots.push({from, to, kind, move, ease});
  };
  for (const s of SEGMENTS) {
    const S = s.start;
    const E = s.start + s.duration;
    if (s.type === 'hook') add(S, E, 'wide', 'cut');
    if (s.type === 'intro') {
      add(S, S + IB.lines[1], 'bossPush', 'ease', 20);
      add(S + IB.lines[1], E, 'bossDutch', 'cut');
    }
    if (s.type === 'round' || s.type === 'final') {
      const b = s.b;
      const fin = s.type === 'final';
      add(S, S + b.lines[0], 'wide', s.roundIndex === 0 ? 'ease' : 'whip', 14);
      if (fin) {
        add(S + b.lines[0], S + b.lines[1], 'heroLow', 'cut');
        add(S + b.lines[1], S + b.throwAt, 'challengerClose', 'cut');
      } else {
        add(S + b.lines[0], S + b.lines[1], 'challengerClose', 'cut');
        // Line 2 → two-shot, then dolly onto the charging gloves.
        const dollyAt = Math.max(b.lines[1] + voiceFrames(`r${s.roundIndex}-1`) + 2, b.typeStart + 10);
        add(S + b.lines[1], S + Math.min(dollyAt, b.throwAt), 'lowTwoShot', 'cut');
        add(S + Math.min(dollyAt, b.throwAt), S + b.throwAt, 'dollyHands', 'ease', 12);
      }
      add(S + b.throwAt, S + b.impact, 'track', 'ease', 8);
      if (fin) {
        add(S + b.impact, S + b.comeback, 'punch', 'cut');
        add(S + b.comeback, E, 'eyeClose', 'cut');
      } else {
        add(S + b.impact, S + b.comeback, 'punch', 'cut');
        add(S + b.comeback, S + b.toShelf - 4, 'bossClose', 'cut');
        add(S + b.toShelf - 4, E, 'wide', 'ease', 16);
      }
    }
    if (s.type === 'outro') {
      add(S, S + OB.reset, 'lowTwoShot', 'ease', 14);
      add(S + OB.reset, E, 'wide', 'ease', OB.resetLen);
    }
  }
  return shots;
};

export const SHOTS = buildShots();

const shotAt = (frame: number) => {
  const f = Math.max(0, Math.min(frame, TOTAL_FRAMES - 1));
  const i = SHOTS.findIndex((s) => f >= s.from && f < s.to);
  return {i: Math.max(0, i), shot: SHOTS[Math.max(0, i)]};
};

const raw = (shot: Shot, frame: number) => frameShot(shot.kind, clampI(frame, [shot.from, shot.to], [0, 1]));

const mix = (a: Cam, b: Cam, t: number): Cam => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  zoom: lerp(a.zoom, b.zoom, t),
  rot: lerp(a.rot, b.rot, t),
});

export type CamState = Cam & {blur: number; kickX: number};

export const cameraAt = (frame: number): CamState => {
  const {i, shot} = shotAt(frame);
  const target = raw(shot, frame);
  const prev = i > 0 ? SHOTS[i - 1] : null;
  const local = frame - shot.from;
  if (!prev || shot.move === 'cut') {
    // Hard cut with a tiny zoom "kick" so the cut lands with energy.
    const kick = 1 + 0.05 * (1 - pop(local, 0, {damping: 12, stiffness: 300}));
    return {...target, zoom: target.zoom * (prev ? kick : 1), blur: 0, kickX: 0};
  }
  const from = raw(prev, shot.from - 1);
  if (shot.move === 'whip') {
    // Whip-pan: streak sideways out of the old framing into the new one.
    const t = glide(local, 0, 10);
    const swing = Math.sin(Math.PI * Math.min(1, local / 10));
    return {...mix(from, target, t), blur: 24 * swing, kickX: -900 * (1 - t) + 0 * swing};
  }
  const t = glide(local, 0, shot.ease ?? 12);
  return {...mix(from, target, t), blur: 0, kickX: 0};
};

/** CSS transform for the world layer. */
export const worldTransform = (c: CamState) =>
  `translate(${ANCHOR.x + c.kickX}px, ${ANCHOR.y}px) rotate(${c.rot}deg) scale(${c.zoom}) translate(${-c.x}px, ${-c.y}px)`;

void THROW_HAND;
void BOSS_CENTER;
