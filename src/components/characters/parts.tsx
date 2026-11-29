// Reusable SVG building blocks for every character: 3D block text, cartoon
// eyes, mouths and white gloves. All coordinates are in the parent SVG space.
import React, {useId} from 'react';
import type {Expression} from '../../script';
import {HEAVY, OUTLINE, LINE, lighten, darken} from '../../theme';

const useSvgId = (prefix: string) => prefix + useId().replace(/[^a-zA-Z0-9]/g, '');

// ── 3D block text ────────────────────────────────────────────────────────────
export const BlockText: React.FC<{
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  depth?: number;
  stroke?: number;
  letterSpacing?: number;
  font?: string;
}> = ({x, y, text, size, color, depth = 12, stroke = LINE * 2, letterSpacing = 0, font = HEAVY}) => {
  const id = useSvgId('bt');
  const common = {
    x,
    textAnchor: 'middle' as const,
    dominantBaseline: 'central' as const,
    fontFamily: font,
    fontSize: size,
    letterSpacing,
    strokeLinejoin: 'round' as const,
    paintOrder: 'stroke' as const,
  };
  const layers = [];
  for (let d = depth; d > 0; d -= 3) {
    layers.push(
      <text key={d} {...common} y={y + d} fill={darken(color, 0.45)} stroke={OUTLINE} strokeWidth={stroke}>
        {text}
      </text>,
    );
  }
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lighten(color, 0.45)} />
          <stop offset="0.5" stopColor={lighten(color, 0.3)} />
          <stop offset="0.5" stopColor={color} />
          <stop offset="1" stopColor={color} />
        </linearGradient>
      </defs>
      {layers}
      <text {...common} y={y} fill={`url(#${id})`} stroke={OUTLINE} strokeWidth={stroke}>
        {text}
      </text>
    </g>
  );
};

// ── Eye ──────────────────────────────────────────────────────────────────────
export const Eye: React.FC<{
  cx: number;
  cy: number;
  r: number;
  look: {x: number; y: number};
  open: number;
  expression: Expression;
  lidColor: string;
  /** Mirror lid tilt for the right eye of a pair. */
  side?: -1 | 1;
}> = ({cx, cy, r, look, open, expression, lidColor, side = 1}) => {
  const clip = useSvgId('eye');
  const pupilR = expression === 'shocked' ? r * 0.3 : r * 0.46;
  const px = cx + look.x * r * 0.38;
  const py = cy + look.y * r * 0.3;
  // Lid coverage (0 = none, 1 = fully closed) and tilt per expression.
  const lid = {smug: 0.42, shocked: 0, happy: 0.12, defeated: 0.5}[expression];
  const tilt = {smug: -10, shocked: 0, happy: 0, defeated: 18}[expression] * side;
  const lidY = cy - r + lid * 2 * r;
  return (
    <g transform={`translate(${cx} ${cy}) scale(1 ${Math.max(0.06, open)}) translate(${-cx} ${-cy})`}>
      <defs>
        <clipPath id={clip}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={OUTLINE} strokeWidth={LINE} />
      <g clipPath={`url(#${clip})`}>
        <circle cx={px} cy={py} r={pupilR} fill={OUTLINE} />
        <circle cx={px - pupilR * 0.35} cy={py - pupilR * 0.4} r={pupilR * 0.32} fill="#fff" />
        {lid > 0 && (
          <g transform={`rotate(${tilt} ${cx} ${cy})`}>
            <rect x={cx - r * 1.5} y={cy - r * 2} width={r * 3} height={lidY - (cy - r * 2)} fill={lidColor} />
            <line x1={cx - r * 1.5} x2={cx + r * 1.5} y1={lidY} y2={lidY} stroke={OUTLINE} strokeWidth={LINE} />
          </g>
        )}
      </g>
      {expression === 'happy' && (
        <path
          d={`M ${cx - r * 0.8} ${cy + r * 1.15} Q ${cx} ${cy + r * 0.75} ${cx + r * 0.8} ${cy + r * 1.15}`}
          stroke={OUTLINE}
          strokeWidth={LINE * 0.7}
          fill="none"
          strokeLinecap="round"
        />
      )}
    </g>
  );
};

// ── Mouth ────────────────────────────────────────────────────────────────────
export const Mouth: React.FC<{cx: number; cy: number; w: number; expression: Expression; talk: number}> = ({
  cx,
  cy,
  w,
  expression,
  talk,
}) => {
  const s = {stroke: OUTLINE, strokeWidth: LINE, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  if (talk > 0.05 || expression === 'shocked') {
    const open = expression === 'shocked' ? Math.max(0.8, talk) : talk;
    const rx = w * (expression === 'shocked' ? 0.26 : 0.34);
    const ry = w * 0.08 + w * 0.3 * open;
    return (
      <g>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#4A0D1F" {...s} />
        <ellipse cx={cx} cy={cy + ry * 0.45} rx={rx * 0.55} ry={ry * 0.4} fill="#FF6B8B" />
      </g>
    );
  }
  if (expression === 'happy') {
    return (
      <g>
        <path d={`M ${cx - w / 2} ${cy - w * 0.08} Q ${cx} ${cy + w * 0.62} ${cx + w / 2} ${cy - w * 0.08} Z`} fill="#4A0D1F" {...s} />
        <path d={`M ${cx - w * 0.22} ${cy + w * 0.2} Q ${cx} ${cy + w * 0.06} ${cx + w * 0.22} ${cy + w * 0.2} Q ${cx} ${cy + w * 0.34} ${cx - w * 0.22} ${cy + w * 0.2}`} fill="#FF6B8B" />
      </g>
    );
  }
  if (expression === 'defeated') {
    return <path d={`M ${cx - w / 2} ${cy + w * 0.16} Q ${cx} ${cy - w * 0.22} ${cx + w / 2} ${cy + w * 0.16}`} fill="none" {...s} />;
  }
  // smug smirk
  return <path d={`M ${cx - w / 2} ${cy + w * 0.02} Q ${cx + w * 0.05} ${cy + w * 0.3} ${cx + w / 2} ${cy - w * 0.18}`} fill="none" {...s} />;
};

// ── Glove ────────────────────────────────────────────────────────────────────
export type GlovePose = 'fist' | 'point' | 'open';
export type GloveState = {x: number; y: number; rot: number; pose: GlovePose; scale?: number};

/** White cartoon glove. Local "up" (−y) is where the fingers point. */
export const Glove: React.FC<GloveState & {mirror?: boolean}> = ({x, y, rot, pose, scale = 1, mirror}) => {
  const s = {fill: '#fff', stroke: OUTLINE, strokeWidth: LINE, strokeLinejoin: 'round' as const};
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${(mirror ? -1 : 1) * scale} ${scale})`}>
      {/* cuff */}
      <rect x={-24} y={22} width={48} height={22} rx={8} {...s} />
      <line x1={-16} x2={16} y1={33} y2={33} stroke={OUTLINE} strokeWidth={3} />
      {pose === 'open' && (
        <>
          {[-24, -8, 8, 24].map((fx, i) => (
            <rect key={i} x={fx - 8} y={-58 + Math.abs(fx) * 0.35} width={16} height={50} rx={8} {...s} />
          ))}
          <rect x={-46} y={-14} width={16} height={36} rx={8} transform="rotate(-40 -38 4)" {...s} />
          <rect x={-30} y={-24} width={60} height={50} rx={22} {...s} />
          <path d="M -10 -6 L -10 8 M 6 -6 L 6 8" stroke="#D9D9E8" strokeWidth={3} />
        </>
      )}
      {pose === 'point' && (
        <>
          <rect x={-10} y={-84} width={20} height={64} rx={10} {...s} />
          <rect x={-32} y={-30} width={64} height={56} rx={24} {...s} />
          <path d="M -20 -12 Q -8 -18 4 -12" stroke={OUTLINE} strokeWidth={3} fill="none" />
          <rect x={-46} y={-10} width={26} height={18} rx={9} {...s} />
        </>
      )}
      {pose === 'fist' && (
        <>
          <rect x={-32} y={-32} width={64} height={58} rx={26} {...s} />
          <path d="M -14 -28 L -14 -8 M 2 -30 L 2 -8 M 18 -28 L 18 -8" stroke={OUTLINE} strokeWidth={3.5} strokeLinecap="round" />
          <rect x={-44} y={-6} width={26} height={20} rx={10} {...s} />
        </>
      )}
    </g>
  );
};

export const lerpGlove = (a: GloveState, b: GloveState, t: number): GloveState => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  rot: a.rot + (b.rot - a.rot) * t,
  scale: (a.scale ?? 1) + ((b.scale ?? 1) - (a.scale ?? 1)) * t,
  pose: t < 0.5 ? a.pose : b.pose,
});
