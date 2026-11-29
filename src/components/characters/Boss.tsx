// The BOSS: its own name in chunky 3D block letters with one big eye,
// a small mouth and white cartoon gloves.
import React from 'react';
import type {Expression} from '../../script';
import {OUTLINE, LINE, bob, blink} from '../../theme';
import {BlockText, Eye, Glove, Mouth, lerpGlove, type GloveState} from './parts';

export type BossPose = 'idle' | 'point' | 'taunt' | 'block' | 'laugh' | 'defeated';

export type BossProps = {
  name: string;
  color: string;
  x: number;
  y: number;
  scale?: number;
  expression: Expression;
  look: {x: number; y: number};
  talk?: number;
  pose?: BossPose;
  poseT?: number;
  frame: number;
  rotate?: number;
  /** Vertical squash for deflating (1 = normal). */
  squashY?: number;
};

const W = 640;
const H = 440;

const POSES: Record<BossPose, [GloveState, GloveState]> = {
  idle: [
    {x: 40, y: 310, rot: -35, pose: 'open'},
    {x: 600, y: 310, rot: 35, pose: 'open'},
  ],
  point: [
    {x: 20, y: 250, rot: -95, pose: 'point', scale: 1.15},
    {x: 600, y: 310, rot: 35, pose: 'open'},
  ],
  taunt: [
    {x: 40, y: 310, rot: -35, pose: 'open'},
    {x: 610, y: 150, rot: 12, pose: 'point', scale: 1.1},
  ],
  block: [
    {x: 230, y: 270, rot: -12, pose: 'open', scale: 1.45},
    {x: 410, y: 270, rot: 12, pose: 'open', scale: 1.45},
  ],
  laugh: [
    {x: 190, y: 380, rot: -70, pose: 'fist'},
    {x: 450, y: 380, rot: 70, pose: 'fist'},
  ],
  defeated: [
    {x: 70, y: 400, rot: -160, pose: 'open'},
    {x: 570, y: 400, rot: 160, pose: 'open'},
  ],
};

export const Boss: React.FC<BossProps> = ({
  name,
  color,
  x,
  y,
  scale = 1,
  expression,
  look,
  talk = 0,
  pose = 'idle',
  poseT = 0,
  frame,
  rotate = 0,
  squashY = 1,
}) => {
  const b = bob(frame, 1.3, 8);
  const open = blink(frame, 10);
  const [l, r] = POSES[pose].map((g, i) => lerpGlove(POSES.idle[i], g, poseT));
  // Wag the taunting finger / shake laughing fists.
  const wag = pose === 'taunt' ? Math.sin(frame * 0.7) * 16 * poseT : 0;
  const shake = pose === 'laugh' ? Math.sin(frame * 1.9) * 6 * poseT : 0;
  const brow = {smug: [12, -8], shocked: [0, -30], happy: [0, -14], defeated: [-16, 6]}[expression];

  return (
    <svg
      width={W * scale}
      height={H * scale}
      viewBox={`0 0 ${W} ${H}`}
      style={{
        position: 'absolute',
        left: x - (W * scale) / 2,
        top: y - H * scale + 14 * scale,
        overflow: 'visible',
        rotate: `${rotate}deg`,
        transformOrigin: '50% 100%',
      }}
    >
      <ellipse cx={W / 2} cy={H - 12} rx={250 - b * 3} ry={26} fill="rgba(0,0,0,0.28)" />
      <g
        transform={`translate(0 ${b - 8 + shake}) translate(${W / 2} ${H}) scale(${1 - b * 0.003} ${(1 + b * 0.005) * squashY}) translate(${-W / 2} ${-H})`}
        style={{filter: 'drop-shadow(0 12px 0 rgba(0,0,0,0.22))'}}
      >
        <Glove {...l} rot={l.rot} mirror />
        <BlockText x={W / 2} y={292} text={name} size={176} color={color} depth={18} stroke={LINE * 2} letterSpacing={-2} />
        <Eye cx={W / 2} cy={160} r={82} look={look} open={open} expression={expression} lidColor={color} />
        {/* brow */}
        <path
          d={`M ${W / 2 - 86} ${86 + brow[1] + brow[0]} L ${W / 2 + 86} ${86 + brow[1] - brow[0]}`}
          stroke={OUTLINE}
          strokeWidth={22}
          strokeLinecap="round"
        />
        <Mouth cx={W / 2} cy={300} w={78} expression={expression} talk={talk} />
        <Glove {...r} rot={r.rot + wag} />
      </g>
    </svg>
  );
};
