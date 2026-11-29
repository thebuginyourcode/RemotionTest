// A challenger (or the hero): a cute character built from its own glyph.
import React from 'react';
import type {CharacterDef, Expression} from '../../script';
import {OUTLINE, LINE, MONO, bob, blink, lighten} from '../../theme';
import {BlockText, Eye, Glove, Mouth, lerpGlove, type GloveState} from './parts';

export type ChallengerPose = 'idle' | 'charge' | 'throw' | 'hurt' | 'cheer' | 'point';

export type ChallengerProps = {
  def: CharacterDef;
  /** Center x / floor y in composition pixels. */
  x: number;
  y: number;
  scale?: number;
  expression: Expression;
  look: {x: number; y: number};
  /** Mouth open amount 0..1 (talking). */
  talk?: number;
  pose?: ChallengerPose;
  /** 0..1 blend from idle to `pose`. */
  poseT?: number;
  frame: number;
  blinkOffset?: number;
  rotate?: number;
  /** Glow around the gloves while charging (0..1). */
  glow?: number;
  showShadow?: boolean;
};

const W = 360;
const H = 400;

const POSES: Record<ChallengerPose, [GloveState, GloveState]> = {
  idle: [
    {x: 40, y: 290, rot: -20, pose: 'fist'},
    {x: 320, y: 290, rot: 20, pose: 'fist'},
  ],
  charge: [
    {x: 270, y: 240, rot: 60, pose: 'open'},
    {x: 335, y: 310, rot: 115, pose: 'open'},
  ],
  throw: [
    {x: 50, y: 230, rot: -70, pose: 'fist'},
    {x: 375, y: 205, rot: 90, pose: 'open', scale: 1.15},
  ],
  hurt: [
    {x: 105, y: 150, rot: -10, pose: 'open'},
    {x: 255, y: 150, rot: 10, pose: 'open'},
  ],
  cheer: [
    {x: 35, y: 95, rot: -25, pose: 'open'},
    {x: 325, y: 95, rot: 25, pose: 'open'},
  ],
  point: [
    {x: 40, y: 290, rot: -20, pose: 'fist'},
    {x: 335, y: 175, rot: 25, pose: 'point'},
  ],
};

/** Face layout per body kind. */
const FACE = {
  blob: {eyes: [[135, 175], [225, 175]], r: 34, mouth: [180, 228], mouthW: 54},
  glyph: {eyes: [[138, 170], [222, 170]], r: 33, mouth: [180, 238], mouthW: 50},
  quote: {eyes: [[140, 168], [220, 168]], r: 30, mouth: [180, 262], mouthW: 46},
} as const;

export const Challenger: React.FC<ChallengerProps> = ({
  def,
  x,
  y,
  scale = 1,
  expression,
  look,
  talk = 0,
  pose = 'idle',
  poseT = 0,
  frame,
  blinkOffset = 40,
  rotate = 0,
  glow = 0,
  showShadow = true,
}) => {
  const b = bob(frame, blinkOffset * 0.3, 7);
  const open = blink(frame, blinkOffset);
  const face = FACE[def.kind];
  const [l, r] = POSES[pose].map((g, i) => lerpGlove(POSES.idle[i], g, poseT));
  const wiggle = pose === 'cheer' ? Math.sin(frame * 0.6) * 8 * poseT : 0;
  const light = lighten(def.color, 0.35);

  return (
    <svg
      width={W * scale}
      height={H * scale}
      viewBox={`0 0 ${W} ${H}`}
      style={{
        position: 'absolute',
        left: x - (W * scale) / 2,
        top: y - H * scale + 12 * scale,
        overflow: 'visible',
        rotate: `${rotate}deg`,
        transformOrigin: '50% 100%',
      }}
    >
      {showShadow && (
        <ellipse cx={W / 2} cy={H - 10} rx={130 - b * 2} ry={20} fill="rgba(0,0,0,0.28)" />
      )}
      <g
        transform={`translate(0 ${b - 6}) translate(${W / 2} ${H}) scale(${1 - b * 0.004} ${1 + b * 0.006}) translate(${-W / 2} ${-H})`}
        style={{filter: 'drop-shadow(0 10px 0 rgba(0,0,0,0.22))'}}
      >
        {/* back glove */}
        <Glove {...l} y={l.y + wiggle} mirror />

        {def.kind === 'blob' && (
          <g>
            <defs>
              <linearGradient id={`blob-${def.name.replace(/[^a-z0-9]/gi, "")}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={light} />
                <stop offset="0.5" stopColor={light} />
                <stop offset="0.5" stopColor={def.color} />
                <stop offset="1" stopColor={def.color} />
              </linearGradient>
            </defs>
            <path
              d="M 180 88 C 270 86 318 150 318 236 C 318 320 268 372 180 372 C 92 372 42 320 42 236 C 42 150 90 90 180 88 Z"
              fill={`url(#blob-${def.name.replace(/[^a-z0-9]/gi, "")})`}
              stroke={OUTLINE}
              strokeWidth={LINE}
            />
            <ellipse cx={128} cy={122} rx={26} ry={13} fill="rgba(255,255,255,0.55)" transform="rotate(-25 128 122)" />
            <BlockText x={180} y={308} text={def.glyph} size={def.glyphSize * 0.62} color="#ffffff" depth={6} stroke={10} />
          </g>
        )}

        {def.kind === 'glyph' && (
          <BlockText x={180} y={215} text={def.glyph} size={def.glyphSize} color={def.color} depth={14} stroke={LINE * 2} />
        )}

        {def.kind === 'quote' && (
          <g>
            <BlockText x={52} y={175} text="“" size={230} color={def.color} depth={10} />
            <BlockText x={310} y={175} text="”" size={230} color={def.color} depth={10} />
            <BlockText x={180} y={238} text={def.glyph} size={def.glyphSize} color="#FFE4F2" depth={12} />
          </g>
        )}

        {/* face */}
        {face.eyes.map(([ex, ey], i) => (
          <Eye
            key={i}
            cx={ex}
            cy={ey}
            r={face.r}
            look={look}
            open={open}
            expression={expression}
            lidColor={def.kind === 'quote' ? '#FFE4F2' : def.color}
            side={i === 0 ? 1 : -1}
          />
        ))}
        {def.accessory === 'monocle' && (
          <g>
            <circle cx={face.eyes[1][0]} cy={face.eyes[1][1]} r={face.r + 12} fill="rgba(200,240,255,0.25)" stroke="#FFC93C" strokeWidth={9} />
            <circle cx={face.eyes[1][0]} cy={face.eyes[1][1]} r={face.r + 12} fill="none" stroke={OUTLINE} strokeWidth={3} />
            <path
              d={`M ${face.eyes[1][0] + face.r + 10} ${face.eyes[1][1] + 10} Q ${face.eyes[1][0] + 70} ${face.eyes[1][1] + 90} ${face.eyes[1][0] + 30} ${face.eyes[1][1] + 140}`}
              fill="none"
              stroke="#FFC93C"
              strokeWidth={5}
              strokeDasharray="8 6"
            />
          </g>
        )}
        <Mouth cx={face.mouth[0]} cy={face.mouth[1]} w={face.mouthW} expression={expression} talk={talk} />

        {def.badge && (
          <g>
            <rect x={180 - def.badge.length * 13 - 20} y={330} width={def.badge.length * 26 + 40} height={52} rx={26} fill="#fff" stroke={OUTLINE} strokeWidth={LINE} />
            <text x={180} y={357} textAnchor="middle" dominantBaseline="central" fontFamily={MONO} fontWeight={800} fontSize={32} fill={OUTLINE}>
              {def.badge}
            </text>
          </g>
        )}

        {/* charge glow */}
        {glow > 0 && (
          <circle cx={310} cy={270} r={60 + glow * 30} fill={lighten(def.color, 0.6)} opacity={0.35 * glow} />
        )}
        {/* front glove */}
        <Glove {...r} y={r.y - wiggle} />
      </g>
    </svg>
  );
};
