// Pure functions: frame → what every actor is doing. Components stay dumb.
import type {CharacterDef, Expression} from './script';
import {script} from './script';
import type {BossPose} from './components/characters/Boss';
import type {ChallengerPose} from './components/characters/Challenger';
import {IB, OB, TYPE_SPEED, beatsOf, getSegment, SEGMENTS, speakingAt, TOTAL_ROUNDS} from './timeline';
import {FLOOR_Y, clampI, glide, lerp, pop} from './theme';

export const HOOK_BOSS = {x: 480, y: FLOOR_Y, s: 1.0};
export const FIGHT_BOSS = {x: 650, y: FLOOR_Y, s: 0.84};
export const FIGHT_CHALLENGER = {x: 225, y: FLOOR_Y, s: 0.95};
export const SHELF_Y = 772;
export const SHELF_SLOTS = [150, 295, 440, 585];
export const SHELF_SCALE = 0.36;

/** Boss face/glove anchor points in composition space while fighting. */
export const BOSS_CENTER = {x: FIGHT_BOSS.x, y: FIGHT_BOSS.y - (440 - 270) * FIGHT_BOSS.s};
export const THROW_HAND = {
  x: FIGHT_CHALLENGER.x + (375 - 180) * FIGHT_CHALLENGER.s,
  y: FIGHT_CHALLENGER.y - (400 - 205) * FIGHT_CHALLENGER.s,
};
export const CHARGE_HAND = {
  x: FIGHT_CHALLENGER.x + (320 - 180) * FIGHT_CHALLENGER.s,
  y: FIGHT_CHALLENGER.y - (400 - 270) * FIGHT_CHALLENGER.s,
};

/** Mouth flap while the beat's speaker is `who`. */
const talkFor = (frame: number, who: 'boss' | 'challenger') => {
  const s = speakingAt(frame, who);
  if (!s) return 0;
  return 0.35 + 0.65 * Math.abs(Math.sin((frame - s.from) * 0.55));
};

/** Blend a pose in at `a` and back out at `b`. */
const window = (local: number, a: number, b: number) => pop(local, a, {damping: 12}) * (1 - pop(local, b, {damping: 12}));

// ── Boss ─────────────────────────────────────────────────────────────────────
export type BossState = {
  x: number;
  y: number;
  scale: number;
  expression: Expression;
  pose: BossPose;
  poseT: number;
  look: {x: number; y: number};
  talk: number;
  rotate: number;
  squashY: number;
};

const HOOK_LOOK = {x: -0.25, y: -0.6};

export const bossState = (frame: number): BossState => {
  const {seg, local} = getSegment(frame);
  const B = beatsOf(seg);
  const talk = talkFor(frame, 'boss');
  let posT = 1;
  let expression: Expression = 'smug';
  let pose: BossPose = 'idle';
  let poseT = 0;
  let look = {x: -1, y: 0};
  let extra = 1;
  let squashY = 1;
  let rotate = 0;

  if (seg.type === 'hook') {
    posT = 0;
    pose = 'taunt';
    poseT = window(local, 16, 46);
    const toCam = clampI(local, [14, 20, 44, 52], [0, 1, 1, 0]);
    look = {x: lerp(HOOK_LOOK.x, 0, toCam), y: lerp(HOOK_LOOK.y, 0, toCam)};
  } else if (seg.type === 'intro') {
    posT = 0;
    look = {x: 0, y: 0};
    if (local < IB.lines[1]) {
      pose = 'point';
      poseT = window(local, 0, IB.lines[1] - 4);
    } else {
      pose = 'laugh';
      expression = 'happy';
      poseT = pop(local, IB.lines[1]);
    }
  } else if (seg.type === 'round') {
    posT = seg.roundIndex === 0 ? glide(local, 0, 16) : 1;
    if (local >= B.throwAt && local < B.impact) {
      expression = 'shocked';
      pose = 'block';
      poseT = pop(local, B.throwAt + 2);
    } else if (local >= B.impact && local < B.comeback) {
      expression = 'happy';
      pose = local < B.impact + 8 ? 'block' : 'laugh';
      poseT = 1;
      look = {x: -0.6, y: 0};
    } else if (local >= B.comeback) {
      pose = 'taunt';
      poseT = pop(local, B.comeback);
      look = {x: -0.2, y: 0};
    } else if (local >= B.typeStart) {
      look = {x: -0.5, y: -0.9}; // reading the code
    }
    // ×10 growth ray: boss swells, then snaps back on the block.
    if (seg.round!.attack === 'grow') {
      const g = clampI(local, [B.throwAt, B.impact], [0, 1]);
      extra = 1 + 0.32 * g * (1 - pop(local, B.impact, {damping: 7}));
    }
  } else if (seg.type === 'final') {
    if (local >= B.throwAt && local < B.impact) {
      expression = 'shocked';
      pose = 'block';
      poseT = pop(local, B.throwAt + 2);
    } else if (local >= B.impact) {
      expression = local >= B.comeback ? 'shocked' : 'defeated';
      pose = 'defeated';
      poseT = pop(local, B.impact);
      const d = pop(local, B.impact, {damping: 8});
      squashY = 1 - 0.16 * d;
      extra = 1 - 0.08 * d;
      rotate = 6 * d;
      look = {x: -0.4, y: 0.2};
    } else if (local >= B.typeStart) {
      look = {x: -0.5, y: -0.9};
    }
  } else {
    // outro: defeated, then reset into the exact frame-1 pose.
    const r = glide(local, OB.reset, OB.resetLen);
    posT = 1 - r;
    const inflate = pop(local, OB.reset, {durationInFrames: OB.resetLen});
    if (local < OB.reset) {
      expression = 'defeated';
      pose = 'defeated';
      poseT = 1;
      squashY = 1 - 0.16;
      extra = 1 - 0.08;
      rotate = 6;
      look = {x: -0.4, y: 0.2};
    } else {
      expression = 'smug';
      pose = 'defeated';
      poseT = 1 - inflate;
      squashY = lerp(0.84, 1, inflate);
      extra = lerp(0.92, 1, inflate);
      rotate = lerp(6, 0, inflate);
      look = {x: lerp(-0.4, HOOK_LOOK.x, inflate), y: lerp(0.2, HOOK_LOOK.y, inflate)};
    }
  }

  return {
    x: lerp(HOOK_BOSS.x, FIGHT_BOSS.x, posT),
    y: FLOOR_Y,
    scale: lerp(HOOK_BOSS.s, FIGHT_BOSS.s, posT) * extra,
    expression,
    pose,
    poseT,
    look,
    talk,
    rotate,
    squashY,
  };
};

// ── Challengers ──────────────────────────────────────────────────────────────
export type ChallengerState = {
  def: CharacterDef;
  x: number;
  y: number;
  scale: number;
  expression: Expression;
  pose: ChallengerPose;
  poseT: number;
  look: {x: number; y: number};
  talk: number;
  rotate: number;
  glow: number;
  blinkOffset: number;
};

export const challengerState = (frame: number): ChallengerState | null => {
  const {seg, local} = getSegment(frame);
  const B = beatsOf(seg);
  if (seg.type !== 'round' && seg.type !== 'final' && seg.type !== 'outro') return null;
  const isFinal = seg.type !== 'round';
  const def = isFinal ? script.hero.challenger : seg.round!.challenger;
  const talk = talkFor(frame, 'challenger');
  const blinkOffset = 40 + seg.roundIndex * 23;

  let x = FIGHT_CHALLENGER.x;
  let y = FIGHT_CHALLENGER.y;
  let scale = FIGHT_CHALLENGER.s;
  let expression: Expression = 'happy';
  let pose: ChallengerPose = 'idle';
  let poseT = 0;
  let rotate = 0;
  let glow = 0;
  let look = talk > 0 ? {x: 0.3, y: 0} : {x: 1, y: 0};

  if (seg.type === 'outro') {
    expression = 'happy';
    pose = 'cheer';
    poseT = 1;
    const off = pop(local, OB.reset - 6, {damping: 14});
    x = lerp(FIGHT_CHALLENGER.x, -320, off);
    y = FIGHT_CHALLENGER.y - Math.sin(Math.PI * Math.min(1, off)) * 160;
    return {def, x, y, scale, expression, pose, poseT, look: {x: 0.2, y: 0}, talk, rotate: -20 * off, glow, blinkOffset};
  }

  const enter = pop(local, B.enter, {damping: 12});
  x = lerp(-280, FIGHT_CHALLENGER.x, enter);
  rotate = (1 - enter) * -25;

  if (isFinal && local >= B.lines[0] && local < B.typeStart) {
    pose = 'point';
    poseT = window(local, B.lines[0], B.typeStart - 4);
    expression = 'smug';
  }
  if (local >= B.typeStart && local < B.throwAt) {
    pose = 'charge';
    poseT = pop(local, B.typeStart);
    glow = clampI(local, [B.typeStart, B.throwAt], [0.2, 1]);
    look = {x: 0.4, y: -0.9}; // watching its code
    expression = 'smug';
  } else if (local >= B.throwAt && local < B.impact) {
    pose = 'throw';
    poseT = pop(local, B.throwAt, {stiffness: 320});
    look = {x: 1, y: 0};
  }

  if (!isFinal && local >= B.impact) {
    // Blocked! Knocked back, shocked, then defeated.
    const k = pop(local, B.impact, {damping: 8});
    expression = local < B.comeback ? 'shocked' : 'defeated';
    pose = 'hurt';
    poseT = pop(local, B.impact);
    x -= 40 * k * (1 - pop(local, B.impact + 10));
    rotate = -10 * k * (1 - pop(local, B.comeback));
    look = {x: 1, y: 0};
    if (local >= B.toShelf) {
      const t = pop(local, B.toShelf, {damping: 14});
      const slot = SHELF_SLOTS[seg.roundIndex];
      x = lerp(FIGHT_CHALLENGER.x, slot, t);
      y = lerp(FIGHT_CHALLENGER.y, SHELF_Y, t) - Math.sin(Math.PI * Math.min(1, t)) * 240;
      scale = lerp(FIGHT_CHALLENGER.s, SHELF_SCALE, t);
      rotate = 360 * Math.min(1, t);
      poseT = 1 - Math.min(1, t);
    }
  }
  if (isFinal && local >= B.impact) {
    expression = 'happy';
    pose = 'cheer';
    poseT = pop(local, B.impact);
    look = {x: 0.3, y: 0};
    y -= Math.abs(Math.sin((local - B.impact) * 0.25)) * 30 * Math.min(1, (local - B.impact) / 6);
  }
  return {def, x, y, scale, expression, pose, poseT, look, talk, rotate, glow, blinkOffset};
};

// ── NOT EQUAL shelf ─────────────────────────────────────────────────────────
export const shelfState = (frame: number) => {
  const {seg, local} = getSegment(frame);
  const B = beatsOf(seg);
  const plankAt = (() => { const s0 = SEGMENTS.find((s) => s.type === 'round' && s.roundIndex === 0)!; return s0.start + s0.b.toShelf - 6; })();
  let plank = frame >= plankAt ? pop(frame, plankAt) : 0;
  const sitters: {def: CharacterDef; index: number; scale: number}[] = [];
  const beaten = seg.type === 'round' ? seg.roundIndex : seg.type === 'final' || seg.type === 'outro' ? script.rounds.length : 0;
  for (let i = 0; i < beaten; i++) {
    let s = 1;
    if (seg.type === 'outro') s = 1 - pop(local, OB.reset + i * 2, {durationInFrames: 10});
    sitters.push({def: script.rounds[i].challenger, index: i, scale: Math.max(0, s)});
  }
  if (seg.type === 'outro') plank *= Math.max(0, 1 - pop(local, OB.reset + 6, {durationInFrames: 10}));
  return {plank, sitters};
};

// ── HUD ─────────────────────────────────────────────────────────────────────
const healthAt = (frame: number) => {
  const {seg, local} = getSegment(frame);
  const B = beatsOf(seg);
  let ch = 1;
  let boss = 1;
  if (seg.type === 'round') {
    ch = clampI(local, [B.enter, B.enter + 12], [0, 1]) * (1 - clampI(local, [B.impact + 2, B.impact + 20], [0, 1]));
  } else if (seg.type === 'final') {
    ch = clampI(local, [B.enter, B.enter + 12], [0, 1]);
    boss = 1 - clampI(local, [B.drain, B.drain + 24], [0, 1]);
  } else if (seg.type === 'outro') {
    boss = glide(local, OB.reset, OB.resetLen);
  }
  return {ch, boss};
};

export const hudState = (frame: number) => {
  const {seg, local} = getSegment(frame);
  const B = beatsOf(seg);
  const now = healthAt(frame);
  const ghost = healthAt(frame - 8);
  let def: CharacterDef | null = null;
  let pill = 'BOSS FIGHT';
  let pillFrom = 0;
  if (seg.type === 'round' || seg.type === 'final') {
    def = seg.round!.challenger;
    pill = `ROUND ${seg.roundIndex + 1}/${TOTAL_ROUNDS}`;
    pillFrom = seg.start;
  } else if (seg.type === 'outro') {
    if (local < OB.reset) {
      def = script.hero.challenger;
      pill = `ROUND ${TOTAL_ROUNDS}/${TOTAL_ROUNDS}`;
      pillFrom = -100;
    } else {
      pillFrom = seg.start + OB.reset;
    }
  } else {
    pillFrom = -100; // static on frame 1
  }
  return {
    def,
    ch: now.ch,
    boss: now.boss,
    chGhost: Math.max(now.ch, ghost.ch),
    bossGhost: Math.max(now.boss, ghost.boss),
    pill,
    pillPop: pillFrom < 0 ? 1 : pop(frame, pillFrom),
  };
};

// ── Code panel ──────────────────────────────────────────────────────────────
export const codeState = (frame: number) => {
  const {seg, local} = getSegment(frame);
  const B = beatsOf(seg);
  const intro = SEGMENTS[1];
  let panel = 0;
  if (seg.type === 'intro') panel = pop(local, IB.panelIn);
  else if (seg.type === 'round' || seg.type === 'final') panel = 1;
  else if (seg.type === 'outro') panel = 1 - pop(local, OB.reset, {durationInFrames: 12});
  if (seg.type === 'hook') return null;

  let code = script.boss.introCode;
  let typeStart: number = IB.typeStart;
  let resultAt: number = IB.result;
  let explainAt: number = IB.explain;
  let result = script.boss.introResult;
  let explain = script.boss.introExplain;
  let kind: 'value' | 'false' | 'true' = 'value';
  let l = local;
  if (seg.type === 'round' || seg.type === 'final' || seg.type === 'outro') {
    const r = seg.type === 'outro' ? script.hero : seg.round!;
    const B = beatsOf(seg);
    code = r.code;
    typeStart = B.typeStart;
    resultAt = B.result;
    explainAt = B.explain;
    result = r.result;
    explain = r.explain;
    kind = r.result.includes('True') ? 'true' : 'false';
    if (seg.type === 'outro') l = 999;
  }
  void intro;
  const typed = Math.max(0, Math.min(code.length, Math.floor((l - typeStart) * TYPE_SPEED)));
  return {
    panel,
    code,
    typed,
    doneTyping: typed >= code.length,
    result,
    resultPop: l >= resultAt ? pop(l, resultAt, {damping: 8}) : 0,
    explain,
    explainPop: l >= explainAt ? pop(l, explainAt, {damping: 9}) : 0,
    kind,
    frame,
  };
};
