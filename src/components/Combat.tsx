// Attacks, the boss's digit shield, FALSE/TRUE stamps and impact effects.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {script} from '../script';
import {IB, IMPACTS, TYPE_SPEED, beatsOf, getSegment} from '../timeline';
import {BOSS_CENTER, CHARGE_HAND, THROW_HAND, bossState} from '../state';
import {C, HEAVY, MONO, OUTLINE, LINE, clampI, lerp, lighten, outlinedText, pop, rand} from '../theme';

const Pill: React.FC<{x: number; y: number; text: string; color: string; scale?: number; rot?: number; size?: number}> = ({
  x,
  y,
  text,
  color,
  scale = 1,
  rot = 0,
  size = 30,
}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      translate: '-50% -50%',
      scale: String(scale),
      rotate: `${rot}deg`,
      fontFamily: MONO,
      fontWeight: 800,
      fontSize: size,
      color: OUTLINE,
      background: '#fff',
      border: `5px solid ${OUTLINE}`,
      borderRadius: 14,
      padding: '2px 12px',
      whiteSpace: 'nowrap',
      boxShadow: `0 0 0 6px ${color}, 0 0 30px 10px ${lighten(color, 0.4)}`,
    }}
  >
    {text}
  </div>
);

// ── Attacks ─────────────────────────────────────────────────────────────────
export const Attack: React.FC = () => {
  const frame = useCurrentFrame();
  const {seg, local} = getSegment(frame);
  if (seg.type !== 'round' && seg.type !== 'final') return null;
  const r = seg.round!;
  const B = beatsOf(seg);
  const color = r.challenger.color;
  const out: React.ReactNode[] = [];

  // Charge: typed tokens orbit the challenger's gloves.
  if (local >= B.typeStart && local < B.throwAt + 2) {
    const typed = Math.floor((local - B.typeStart) * TYPE_SPEED);
    let idx = 0;
    const toks = r.code.split(' ').map((t) => {
      const start = idx;
      idx += t.length + 1;
      return {t, start};
    });
    const collapse = clampI(local, [B.throwAt - 4, B.throwAt + 2], [0, 1]);
    toks.forEach(({t, start}, i) => {
      if (typed < start + t.length) return;
      const appear = pop(local, B.typeStart + (start + t.length) / TYPE_SPEED, {damping: 8});
      const a = local * 0.16 + (i / toks.length) * Math.PI * 2;
      const rad = lerp(120, 0, collapse);
      out.push(
        <Pill
          key={`tok${i}`}
          x={CHARGE_HAND.x + Math.cos(a) * rad}
          y={CHARGE_HAND.y - 40 + Math.sin(a) * rad * 0.55}
          text={t}
          color={color}
          scale={appear * (1 - collapse * 0.6) * 0.9}
          size={28}
        />,
      );
    });
  }

  const t = clampI(local, [B.throwAt, B.impact], [0, 1]);
  const flying = local >= B.throwAt && local < B.impact;
  const target = {x: BOSS_CENTER.x - 70, y: BOSS_CENTER.y - 20};

  if (flying) {
    if (r.attack === 'shot' || r.attack === 'grow') {
      const px = lerp(THROW_HAND.x, target.x, t);
      const py = lerp(THROW_HAND.y, target.y, t) - Math.sin(Math.PI * t) * (r.attack === 'shot' ? 140 : 0);
      if (r.attack === 'grow') {
        // zig-zag growth ray
        const pts: string[] = [];
        for (let i = 0; i <= 12; i++) {
          const u = i / 12;
          const zz = (i % 2 ? 1 : -1) * 22 * Math.sin(frame * 0.9 + i);
          pts.push(`${lerp(THROW_HAND.x, BOSS_CENTER.x, u)},${lerp(THROW_HAND.y, BOSS_CENTER.y, u) + zz}`);
        }
        out.push(
          <svg key="ray" style={{position: 'absolute', inset: 0, overflow: 'visible'}} width={1080} height={1920}>
            <polyline points={pts.join(' ')} fill="none" stroke={OUTLINE} strokeWidth={30} strokeLinejoin="round" />
            <polyline points={pts.join(' ')} fill="none" stroke={lighten(color, 0.5)} strokeWidth={16} strokeLinejoin="round" />
            <polyline points={pts.join(' ')} fill="none" stroke="#fff" strokeWidth={5} strokeLinejoin="round" />
          </svg>,
        );
      }
      // speed trail
      for (let k = 1; k <= 4; k++) {
        const tt = Math.max(0, t - k * 0.06);
        out.push(
          <div
            key={`trail${k}`}
            style={{
              position: 'absolute',
              left: lerp(THROW_HAND.x, target.x, tt) - 50,
              top: lerp(THROW_HAND.y, target.y, tt) - Math.sin(Math.PI * tt) * (r.attack === 'shot' ? 140 : 0) - 4 + k * 9 - 20,
              width: 110 - k * 14,
              height: 9,
              borderRadius: 5,
              background: lighten(color, 0.3),
              border: `3px solid ${OUTLINE}`,
            }}
          />,
        );
      }
      out.push(<Pill key="shot" x={px} y={py} text={r.code} color={color} scale={lerp(0.8, 1.15, t)} rot={lerp(-8, 6, t)} size={26} />);
    }

    if (r.attack === 'tornado') {
      const cx = lerp(THROW_HAND.x, target.x, t);
      const cy = lerp(THROW_HAND.y, target.y, t);
      out.push(
        <svg key="swirl" style={{position: 'absolute', inset: 0, overflow: 'visible'}} width={1080} height={1920}>
          {[0, 1, 2].map((i) => (
            <ellipse
              key={i}
              cx={cx}
              cy={cy + 30 - i * 40}
              rx={110 - i * 18}
              ry={26}
              fill="none"
              stroke={lighten(color, 0.4)}
              strokeWidth={12}
              strokeDasharray="120 60"
              strokeDashoffset={-frame * 30 * (i % 2 ? 1 : -1)}
              strokeLinecap="round"
            />
          ))}
        </svg>,
      );
      (r.attackTokens ?? []).forEach((tok, i, arr) => {
        const a = frame * 0.55 + (i / arr.length) * Math.PI * 2;
        out.push(
          <Pill key={`tw${i}`} x={cx + Math.cos(a) * 100} y={cy - 20 + Math.sin(a) * 50 - i * 10} text={tok} color={color} size={34} scale={0.95} />,
        );
      });
      out.push(<Pill key="core" x={cx} y={cy - 30} text={r.code} color={color} scale={0.85} rot={Math.sin(frame) * 6} size={26} />);
    }

    if (r.attack === 'lasso') {
      const squeeze = clampI(local, [B.impact - 6, B.impact], [0, 1]);
      const lx = lerp(THROW_HAND.x, BOSS_CENTER.x - 230 + squeeze * 50, t);
      const rx = lerp(THROW_HAND.x, BOSS_CENTER.x + 210 - squeeze * 50, t);
      const ly = lerp(THROW_HAND.y, BOSS_CENTER.y - 40, t) - Math.sin(Math.PI * t) * 120;
      const ry = lerp(THROW_HAND.y, BOSS_CENTER.y - 40, t) - Math.sin(Math.PI * t) * 300;
      const q = (ch: string, x: number, y: number, key: string, rot: number) => (
        <div
          key={key}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            translate: '-50% -50%',
            ...outlinedText(12, color),
            fontSize: 260,
            lineHeight: 1,
            rotate: `${rot}deg`,
          }}
        >
          {ch}
        </div>
      );
      out.push(q('“', lx, ly, 'ql', -20 + t * 20), q('”', rx, ry, 'qr', 20 - t * 20));
      out.push(<Pill key="str" x={lerp(THROW_HAND.x, target.x, t)} y={lerp(THROW_HAND.y, target.y, t)} text={r.code} color={color} scale={lerp(0.8, 1.05, t)} size={26} />);
    }

    if (r.attack === 'beam') {
      const w = clampI(local, [B.throwAt, B.throwAt + 8], [0, 1]);
      out.push(
        <svg key="beam" style={{position: 'absolute', inset: 0, overflow: 'visible'}} width={1080} height={1920}>
          <polygon
            points={`${THROW_HAND.x},${THROW_HAND.y - 14 * w} ${BOSS_CENTER.x + 120},${BOSS_CENTER.y - 170 * w} ${BOSS_CENTER.x + 120},${BOSS_CENTER.y + 110 * w} ${THROW_HAND.x},${THROW_HAND.y + 14 * w}`}
            fill={lighten(color, 0.55)}
            opacity={0.55}
            stroke={OUTLINE}
            strokeWidth={5}
          />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const u = ((local * 0.05 + i / 6) % 1);
            return (
              <line
                key={i}
                x1={lerp(THROW_HAND.x, BOSS_CENTER.x + 120, u)}
                x2={lerp(THROW_HAND.x, BOSS_CENTER.x + 120, u)}
                y1={lerp(THROW_HAND.y - 14, BOSS_CENTER.y - 170, u) * w + THROW_HAND.y * (1 - w)}
                y2={lerp(THROW_HAND.y + 14, BOSS_CENTER.y + 110, u) * w + THROW_HAND.y * (1 - w)}
                stroke="#fff"
                strokeWidth={5}
                opacity={0.8}
              />
            );
          })}
          {/* scan line sweeping over the boss */}
          <rect
            x={BOSS_CENTER.x - 230}
            y={BOSS_CENTER.y - 150 + Math.abs(Math.sin(local * 0.18)) * 250}
            width={460}
            height={14}
            rx={7}
            fill="#B6FFC9"
            stroke={OUTLINE}
            strokeWidth={4}
          />
        </svg>,
      );
      out.push(<Pill key="isclose" x={lerp(THROW_HAND.x, target.x, Math.min(1, t * 1.6))} y={THROW_HAND.y - 70} text={r.code} color={color} scale={0.85} size={26} />);
    }
  }

  return <AbsoluteFill style={{pointerEvents: 'none'}}>{out}</AbsoluteFill>;
};

// ── Boss digit shield / intro digit juggle ──────────────────────────────────
export const DigitShield: React.FC = () => {
  const frame = useCurrentFrame();
  const {seg, local} = getSegment(frame);
  const value = script.boss.hiddenValue;

  if (seg.type === 'intro') {
    // Boss juggles its own digits in an arc over its head.
    // Digits pop away at the cut to the dutch close-up so they never hit the code text.
    const a = pop(local, IB.typeStart + 4) * (1 - pop(local, IB.lines[1] - 3, {damping: 14}));
    if (a <= 0.001) return null;
    const boss = bossState(frame);
    return (
      <AbsoluteFill>
        {value.split('').map((ch, i) => {
          const n = value.length;
          const u = i / (n - 1);
          const phase = (local * 0.12 + u) % 1;
          const x = boss.x + lerp(-330, 330, u);
          const y = 820 - Math.sin(Math.PI * u) * 90 - Math.abs(Math.sin(phase * Math.PI * 2)) * 34;
          const late = i >= 3;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                translate: '-50% -50%',
                fontFamily: MONO,
                fontWeight: 800,
                fontSize: 46,
                color: i === n - 1 ? C.red : late ? '#fff' : C.yellow,
                WebkitTextStroke: `9px ${OUTLINE}`,
                paintOrder: 'stroke fill',
                scale: String(a * (i === n - 1 ? 1.5 : 1)),
                rotate: `${Math.sin(local * 0.3 + i) * 15}deg`,
              }}
            >
              {ch}
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }

  if (seg.type !== 'round' && seg.type !== 'final') return null;
  const B = beatsOf(seg);
  const isFinal = seg.type === 'final';
  const start = B.throwAt + 4;
  const end = isFinal ? B.comeback + 10 : B.impact + 16;
  if (local < start || local > end + 14) return null;
  const p = pop(local, start, {damping: 8}) * (1 - pop(local, end, {damping: 14}));
  const hit = clampI(local, [B.impact, B.impact + 2, B.impact + 10], [0, 1, 0]);

  let text = value;
  let green = false;
  if (isFinal) {
    // The beam eats the noisy trailing digits.
    const tail = value.slice(3); // "00000000000004"
    const keep = Math.round(clampI(local, [B.throwAt + 8, B.impact - 4], [tail.length, 0]));
    text = local >= B.impact ? script.boss.defeatedValue : value.slice(0, 3) + tail.slice(0, keep);
    green = local >= B.impact;
  }
  const border = green ? '#2ED15B' : script.boss.color;
  return (
    <div
      style={{
        position: 'absolute',
        left: BOSS_CENTER.x,
        top: BOSS_CENTER.y - 30,
        translate: '-50% -50%',
        scale: String(Math.max(0, p) * (1 + hit * 0.12)),
        rotate: '-4deg',
        padding: '10px 22px',
        borderRadius: 26,
        background: green ? 'rgba(220,255,230,0.9)' : 'rgba(235,225,255,0.82)',
        border: `${LINE}px solid ${OUTLINE}`,
        boxShadow: `0 0 0 8px ${border}, 0 0 40px 16px ${lighten(border, 0.4)}`,
        fontFamily: MONO,
        fontWeight: 800,
        fontSize: green ? 58 : 38,
        color: green ? '#127A33' : OUTLINE,
        whiteSpace: 'nowrap',
      }}
    >
      <div style={{fontFamily: HEAVY, fontSize: 22, letterSpacing: 3, color: border, textAlign: 'center', marginBottom: -2}}>
        {green ? 'CLOSE ENOUGH' : 'REAL VALUE'}
      </div>
      {text.split('').map((ch, i) => (
        <span key={i} style={{color: !green && i === text.length - 1 && text.length > 4 ? C.red : undefined}}>
          {ch}
        </span>
      ))}
    </div>
  );
};

// ── FALSE / TRUE stamp ──────────────────────────────────────────────────────
const SHARDS = [
  'polygon(0 0, 55% 0, 40% 55%, 0 70%)',
  'polygon(55% 0, 100% 0, 100% 60%, 40% 55%)',
  'polygon(0 70%, 40% 55%, 60% 100%, 0 100%)',
  'polygon(40% 55%, 100% 60%, 100% 100%, 60% 100%)',
];

export const Stamp: React.FC = () => {
  const frame = useCurrentFrame();
  const {seg, local} = getSegment(frame);
  if (seg.type !== 'round' && seg.type !== 'final' && seg.type !== 'outro') return null;
  const isWin = seg.type !== 'round';
  const B = beatsOf(seg);
  const l = seg.type === 'outro' ? local + 999 : local;
  if (seg.type === 'outro' && local > 30) return null;
  if (l < B.impact) return null;
  const slam = pop(l, B.impact, {damping: 10, stiffness: 400});
  const shatterAt = B.impact + 12;
  const sh = isWin ? 0 : clampI(l, [shatterAt, shatterAt + 14], [0, 1]);
  if (sh >= 1) return null;
  const outroOut = seg.type === 'outro' ? 1 - pop(local, 18, {damping: 14}) : 1;
  // The TRUE stamp lifts off the boss so its reaction stays visible.
  const settle = isWin ? pop(l, B.impact + 10, {damping: 12}) : 0;
  // TRUE clears out when the camera cuts to the boss's eye.
  const winOut = isWin ? 1 - pop(l, B.comeback - 2, {damping: 14}) : 1;
  if (winOut <= 0.001) return null;
  const color = isWin ? '#2ED15B' : C.red;
  const label = isWin ? 'TRUE' : 'FALSE';
  const box = (clip?: string, i = 0) => {
    const dx = sh * (i % 2 ? 1 : -1) * 220;
    const dy = sh * (i < 2 ? -160 : 200) + sh * sh * 300;
    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: clip,
          translate: `${dx}px ${dy}px`,
          rotate: `${sh * (i % 2 ? 40 : -40)}deg`,
          opacity: 1 - sh * 0.6,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            border: `14px solid ${color}`,
            outline: `${LINE}px solid ${OUTLINE}`,
            borderRadius: 26,
            background: 'rgba(255,255,255,0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...outlinedText(12, color),
            fontSize: 140,
            boxSizing: 'border-box',
          }}
        >
          {label}
        </div>
      </div>
    );
  };
  return (
    <div
      style={{
        position: 'absolute',
        left: BOSS_CENTER.x - (isWin ? 220 : 250),
        top: BOSS_CENTER.y - 190,
        width: isWin ? 440 : 500,
        height: 200,
        scale: String(lerp(2.8, 1, slam) * outroOut * winOut * (isWin ? 1 - 0.3 * settle : 1)),
        translate: isWin ? `${-40 * settle}px ${-150 * settle}px` : undefined,
        rotate: isWin ? '8deg' : '-14deg',
      }}
    >
      {sh > 0 ? SHARDS.map((c, i) => box(c, i)) : box(undefined, 0)}
    </div>
  );
};

// ── Crack lines, sparkles, speed lines, white flash ─────────────────────────
export const ImpactFX: React.FC = () => {
  const frame = useCurrentFrame();
  const nodes: React.ReactNode[] = [];
  IMPACTS.forEach((imp, k) => {
    const d = frame - imp.frame;
    if (d < 0 || d > 40) return;
    const cx = BOSS_CENTER.x;
    const cy = BOSS_CENTER.y - 90;
    // speed lines
    if (d < 12) {
      const lines = [];
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + rand(i + k * 50) * 0.08;
        const r0 = 330 + rand(i * 7 + d) * 60 + d * 20;
        const r1 = r0 + 500 + rand(i * 3) * 300;
        lines.push(
          <line
            key={i}
            x1={cx + Math.cos(a) * r0}
            y1={cy + Math.sin(a) * r0}
            x2={cx + Math.cos(a) * r1}
            y2={cy + Math.sin(a) * r1}
            stroke="#fff"
            strokeWidth={6 + (i % 3) * 5}
            strokeLinecap="round"
            opacity={1 - d / 12}
          />,
        );
      }
      nodes.push(
        <svg key={`sl${k}`} style={{position: 'absolute', inset: 0}} width={1080} height={1920}>
          {lines}
        </svg>,
      );
    }
    if (imp.kind === 'block' && d < 26) {
      // crack lines spreading from the stamp
      const grow = clampI(d, [0, 6], [0, 1]);
      const cracks = [];
      for (let i = 0; i < 7; i++) {
        let x = cx;
        let y = cy + 10;
        const base = (i / 7) * Math.PI * 2 + 0.3;
        let path = `M ${x} ${y}`;
        for (let s = 0; s < 4; s++) {
          const a = base + rand(i * 10 + s + k) * 0.5;
          const len = (60 + rand(i + s * 3) * 30) * grow;
          x += Math.cos(a) * len;
          y += Math.sin(a) * len;
          path += ` L ${x} ${y}`;
        }
        cracks.push(<path key={i} d={path} fill="none" stroke={OUTLINE} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />);
        cracks.push(<path key={`w${i}`} d={path} fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />);
      }
      nodes.push(
        <svg key={`cr${k}`} style={{position: 'absolute', inset: 0, opacity: clampI(d, [18, 26], [1, 0])}} width={1080} height={1920}>
          {cracks}
        </svg>,
      );
    }
    if (imp.kind === 'win') {
      // sparkles
      const stars = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const p = clampI(d, [0, 22], [0, 1]);
        const r = 140 + p * 260;
        const s = Math.sin(Math.PI * clampI(d, [0, 34], [0, 1])) * (0.7 + (i % 3) * 0.25);
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r * 0.8;
        stars.push(
          <path
            key={i}
            transform={`translate(${x} ${y}) rotate(${d * 12 + i * 30}) scale(${s})`}
            d="M 0 -34 L 9 -9 L 34 0 L 9 9 L 0 34 L -9 9 L -34 0 L -9 -9 Z"
            fill={i % 2 ? '#FFE45C' : '#fff'}
            stroke={OUTLINE}
            strokeWidth={5}
            strokeLinejoin="round"
          />,
        );
      }
      nodes.push(
        <svg key={`sp${k}`} style={{position: 'absolute', inset: 0, overflow: 'visible'}} width={1080} height={1920}>
          {stars}
        </svg>,
      );
    }
  });
  return <AbsoluteFill>{nodes}</AbsoluteFill>;
};

/** 3-frame white flash. */
export const WhiteFlash: React.FC = () => {
  const frame = useCurrentFrame();
  let o = 0;
  for (const imp of IMPACTS) {
    const d = frame - imp.frame;
    if (d >= 0 && d < 3) o = [0.95, 0.65, 0.3][d];
  }
  if (!o) return null;
  return <AbsoluteFill style={{backgroundColor: '#fff', opacity: o}} />;
};

/** 12px screen shake offset for the current frame. */
export const shakeAt = (frame: number) => {
  for (const imp of IMPACTS) {
    const d = frame - imp.frame;
    if (d >= 0 && d < 12) {
      const amp = 12 * (1 - d / 12);
      return {x: rand(frame * 3.1) * amp, y: rand(frame * 7.7 + 1) * amp};
    }
  }
  return {x: 0, y: 0};
};
