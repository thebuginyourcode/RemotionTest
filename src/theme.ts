import {loadFont} from '@remotion/fonts';
import {spring, interpolate, staticFile} from 'remotion';
import {script} from './script';

// Fonts are vendored in public/fonts so renders work offline.
loadFont({family: 'Lilita One', url: staticFile('fonts/LilitaOne-Regular.woff2'), weight: '400'});
loadFont({family: 'JetBrains Mono', url: staticFile('fonts/JetBrainsMono-latin.woff2'), weight: '100 800'});
export const HEAVY = "'Lilita One', 'Noto Sans', 'DejaVu Sans', sans-serif";
export const MONO = "'JetBrains Mono', 'DejaVu Sans Mono', monospace";

export const C = script.colors;
export const OUTLINE = C.outline;
export const LINE = 7; // outline thickness in px

/** Safe zone (YouTube Shorts UI). */
export const SAFE = {left: 60, right: 900, top: 200, bottom: 1500, cx: 480};
export const FLOOR_Y = 1235;

const FPS = script.fps;

/** Snappy spring with overshoot. Returns 0 before `start`. */
export const pop = (frame: number, start: number, opts: {damping?: number; stiffness?: number; mass?: number; durationInFrames?: number} = {}) =>
  spring({
    frame: frame - start,
    fps: FPS,
    config: {damping: opts.damping ?? 9, stiffness: opts.stiffness ?? 190, mass: opts.mass ?? 0.6},
    durationInFrames: opts.durationInFrames,
  });

/** Spring with no overshoot, for camera-like moves. */
export const glide = (frame: number, start: number, durationInFrames?: number) =>
  spring({frame: frame - start, fps: FPS, config: {damping: 200}, durationInFrames});

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const clampI = (frame: number, input: number[], output: number[]) =>
  interpolate(frame, input, output, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** Idle bob, period 30 frames so the whole 870-frame short loops cleanly. */
export const bob = (frame: number, phase = 0, amp = 6) => Math.sin((frame / 30) * Math.PI * 2 + phase) * amp;

/** Eye openness 0..1 with a quick blink every 96 frames. */
export const blink = (frame: number, offset: number) => {
  const p = (((frame + offset) % 96) + 96) % 96;
  return [1, 0.45, 0.08, 0.45][p] ?? 1;
};

/** Lighten a hex color (amt 0..1 towards white). */
export const lighten = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const m = (c: number) => Math.round(c + (255 - c) * amt);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
};

export const darken = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const m = (c: number) => Math.round(c * (1 - amt));
  return `rgb(${m((n >> 16) & 255)},${m((n >> 8) & 255)},${m(n & 255)})`;
};

/** Deterministic pseudo-random in [-1, 1]. */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};

/** Heavy outlined white text style (subtitles, stickers). */
export const outlinedText = (stroke: number, color = '#fff'): React.CSSProperties => ({
  fontFamily: HEAVY,
  color,
  WebkitTextStroke: `${stroke}px ${OUTLINE}`,
  paintOrder: 'stroke fill',
  textShadow: `0 ${Math.round(stroke * 0.8)}px 0 ${OUTLINE}`,
});
