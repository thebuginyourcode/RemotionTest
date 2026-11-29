import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {script} from '../script';
import {IMPACTS, OB, SEGMENTS, TOTAL_FRAMES, getSegment} from '../timeline';
import {clampI, darken, lighten} from '../theme';

/** Round color at a frame, with a quick blend at each segment change. */
export const roundColor = (frame: number) => {
  const {seg, local} = getSegment(frame);
  const idx = SEGMENTS.indexOf(seg);
  const prev = idx > 0 ? SEGMENTS[idx - 1].color : seg.color;
  if (seg.type === 'outro') {
    return interpolateColors(local, [OB.reset, OB.reset + 10], [script.hero.color, script.boss.color]);
  }
  return interpolateColors(local, [0, 8], [prev, seg.color]);
};

/** 0..1 red flash after the boss blocks a hit. */
export const redFlash = (frame: number) => {
  let v = 0;
  for (const imp of IMPACTS) {
    if (imp.kind !== 'block') continue;
    v = Math.max(v, clampI(frame - imp.frame, [0, 2, 16], [0, 1, 0]));
  }
  return v;
};

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const base = roundColor(frame);
  const hex = toHex(base);
  const red = redFlash(frame);
  // Two ray periods over the whole video → loops seamlessly.
  const rot = (frame / TOTAL_FRAMES) * 30;
  return (
    <AbsoluteFill style={{backgroundColor: hex}}>
      <AbsoluteFill
        style={{
          background: `repeating-conic-gradient(from ${rot}deg at 50% 52%, ${lighten(hex, 0.12)} 0deg 7.5deg, ${darken(hex, 0.06)} 7.5deg 15deg)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 52%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.35) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(20,10,40,0.16) 3px, transparent 3.6px)',
          backgroundSize: '40px 40px',
        }}
      />
      <AbsoluteFill style={{backgroundColor: script.colors.red, opacity: red * 0.75, mixBlendMode: 'multiply'}} />
      <AbsoluteFill style={{backgroundColor: script.colors.red, opacity: red * 0.25}} />
    </AbsoluteFill>
  );
};

/** interpolateColors returns rgba(); convert to #rrggbb for lighten/darken. */
const toHex = (c: string) => {
  if (c.startsWith('#')) return c;
  const m = c.match(/[\d.]+/g)!.map(Number);
  return '#' + m.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
};
