// Text overlays: subtitles, sticker title, teaser, round banners, move callouts.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {script} from '../script';
import {FB, IB, OB, RB, beatAt, getSegment} from '../timeline';
import {challengerState} from '../state';
import {C, HEAVY, OUTLINE, LINE, SAFE, clampI, glide, lighten, outlinedText, pop} from '../theme';

// ── Subtitles ───────────────────────────────────────────────────────────────
export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const b = beatAt(frame);
  if (!b) return null;
  const p = pop(frame, b.from, {damping: 8, stiffness: 260});
  const {seg} = getSegment(frame);
  const tagColor = b.who === 'boss' ? script.boss.color : seg.round?.challenger.color ?? script.hero.color;
  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE.left,
        width: SAFE.right - SAFE.left,
        top: 1290,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          fontFamily: HEAVY,
          fontSize: 32,
          letterSpacing: 4,
          color: '#fff',
          background: tagColor,
          border: `5px solid ${OUTLINE}`,
          borderRadius: 14,
          padding: '2px 18px',
          fontVariant: 'small-caps',
          boxShadow: '0 5px 0 rgba(0,0,0,0.35)',
          scale: String(p),
          rotate: '-3deg',
        }}
      >
        {b.speaker.toLowerCase()}
      </div>
      <div
        style={{
          ...outlinedText(14),
          fontSize: b.text.length > 16 ? 88 : 104,
          lineHeight: 1.0,
          textAlign: 'center',
          marginTop: 10,
          scale: String(p),
          rotate: `${(1 - p) * 8}deg`,
        }}
      >
        {b.text}
      </div>
    </div>
  );
};

// ── Frame-1 sticker title ───────────────────────────────────────────────────
const STICKERS = [
  {rot: -5, size: 64, bg: '#FFFFFF', fg: OUTLINE, dx: -30},
  {rot: 3, size: 84, bg: C.yellow, fg: OUTLINE, dx: 20},
  {rot: -4, size: 120, bg: C.red, fg: '#FFFFFF', dx: -10},
];

export const TitleStickers: React.FC = () => {
  const frame = useCurrentFrame();
  const {seg, local} = getSegment(frame);
  let vis = [1, 1, 1];
  let bump = [0, 0, 0];
  if (seg.type === 'hook') {
    bump = [clampI(local, [20, 24, 30], [0, 1, 0]), clampI(local, [26, 30, 36], [0, 1, 0]), clampI(local, [34, 38, 46], [0, 1, 0])];
  } else if (seg.type === 'intro') {
    vis = [0, 1, 2].map((i) => 1 - pop(local, IB.titleOut + i * 2, {damping: 14}));
  } else if (seg.type === 'outro') {
    vis = [0, 1, 2].map((i) =>
      local < OB.reset ? 0 : pop(local, OB.reset + 4 + i * 3, {durationInFrames: 14}),
    );
  } else {
    return null;
  }
  return (
    <div style={{position: 'absolute', left: SAFE.left, width: SAFE.right - SAFE.left, top: 420}}>
      {script.title.map((t, i) => {
        const st = STICKERS[i];
        const v = vis[i];
        if (v <= 0.001 && seg.type !== 'hook') return null;
        const flyUp = seg.type === 'intro' ? (1 - v) * -500 : 0;
        return (
          <div key={i} style={{display: 'flex', justifyContent: 'center', marginTop: i === 0 ? 0 : 14}}>
            <div
              style={{
                fontFamily: HEAVY,
                fontSize: st.size,
                lineHeight: 1.05,
                color: st.fg,
                background: st.bg,
                padding: '8px 30px 4px',
                borderRadius: 22,
                border: `${LINE + 1}px solid ${OUTLINE}`,
                boxShadow: `0 12px 0 ${OUTLINE}, 0 22px 24px rgba(0,0,0,0.25)`,
                WebkitTextStroke: st.fg === '#FFFFFF' ? `10px ${OUTLINE}` : undefined,
                paintOrder: 'stroke fill',
                rotate: `${st.rot + bump[i] * 4}deg`,
                scale: String(Math.max(0, v) * (1 + bump[i] * 0.12)),
                translate: `${st.dx}px ${flyUp}px`,
                whiteSpace: 'nowrap',
              }}
            >
              {t}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── Teaser ──────────────────────────────────────────────────────────────────
export const Teaser: React.FC = () => {
  const frame = useCurrentFrame();
  const {seg, local} = getSegment(frame);
  let p = 0;
  if (seg.type === 'intro') p = pop(local, IB.teaser, {damping: 8});
  else if (seg.type === 'round' && seg.roundIndex === 0) p = 1 - pop(local, 0, {damping: 14});
  if (p <= 0.001) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 540,
        top: 545,
        fontFamily: HEAVY,
        fontSize: 44,
        color: OUTLINE,
        background: '#fff',
        border: `6px solid ${OUTLINE}`,
        borderRadius: 18,
        padding: '6px 18px',
        rotate: `${6 + Math.sin(frame * 0.3) * 3}deg`,
        scale: String(p),
        boxShadow: '0 8px 0 rgba(0,0,0,0.3)',
        whiteSpace: 'nowrap',
      }}
    >
      {script.teaser}
    </div>
  );
};

// ── Round banner ────────────────────────────────────────────────────────────
export const RoundBanner: React.FC = () => {
  const frame = useCurrentFrame();
  const {seg, local} = getSegment(frame);
  if (seg.type !== 'round' && seg.type !== 'final') return null;
  const B = seg.type === 'final' ? FB : RB;
  if (local > B.bannerOut + 16) return null;
  const isFinal = seg.type === 'final';
  const inT = pop(local, B.banner, {damping: 11, stiffness: 260});
  const outT = glide(local, B.bannerOut, 12);
  const x = (1 - inT) * 1300 - outT * 1500;
  const def = seg.round!.challenger;
  const bg = isFinal ? '#1E9E45' : '#111';
  const titleColor = isFinal ? '#FFFFFF' : C.yellow;
  return (
    <div
      style={{
        position: 'absolute',
        left: -120,
        width: 1320,
        top: 610,
        height: 220,
        rotate: '-7deg',
        translate: `${x}px 0`,
        background: bg,
        borderTop: `10px solid ${isFinal ? lighten('#2ED15B', 0.5) : C.yellow}`,
        borderBottom: `10px solid ${isFinal ? lighten('#2ED15B', 0.5) : C.yellow}`,
        boxShadow: '0 16px 0 rgba(0,0,0,0.35)',
      }}
    >
      {/* speed stripes */}
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: 100 + ((i * 260 + local * 40) % 1300),
            top: 20 + i * 38,
            width: 140,
            height: 6,
            background: 'rgba(255,255,255,0.18)',
            borderRadius: 3,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: 120 + SAFE.left,
          width: SAFE.right - SAFE.left,
          top: 8,
          textAlign: 'center',
          ...outlinedText(12, titleColor),
          fontSize: isFinal ? 112 : 124,
          lineHeight: 1.05,
          letterSpacing: 2,
        }}
      >
        {isFinal ? 'FINAL ROUND' : `ROUND ${seg.roundIndex + 1}`}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 120 + SAFE.left,
          width: SAFE.right - SAFE.left,
          top: 136,
          textAlign: 'center',
          ...outlinedText(9, lighten(def.color, 0.2)),
          fontSize: 60,
          lineHeight: 1,
        }}
      >
        {isFinal ? `★ ${def.name} ★` : `VS ${def.name}`}
      </div>
    </div>
  );
};

// ── Special-move callout over the challenger ───────────────────────────────
export const MoveCallout: React.FC = () => {
  const frame = useCurrentFrame();
  const {seg, local} = getSegment(frame);
  if (seg.type !== 'round' && seg.type !== 'final') return null;
  const B = seg.type === 'final' ? FB : RB;
  const a = B.throwAt - 4;
  const end = B.impact + 2;
  if (local < a || local > end + 10) return null;
  const p = pop(local, a, {damping: 7, stiffness: 300}) * (1 - pop(local, end, {damping: 14}));
  const ch = challengerState(frame);
  const color = seg.round!.challenger.color;
  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE.left,
        top: 760,
        width: 560,
        display: 'flex',
        justifyContent: 'center',
        translate: `${(ch?.x ?? 225) - 245}px 0`,
      }}
    >
      <div
        style={{
          ...outlinedText(11),
          fontSize: 66,
          background: color,
          border: `${LINE}px solid ${OUTLINE}`,
          borderRadius: 20,
          padding: '2px 24px',
          rotate: '-8deg',
          scale: String(Math.max(0, p)),
          boxShadow: `0 10px 0 ${OUTLINE}`,
          whiteSpace: 'nowrap',
        }}
      >
        {seg.round!.move}
      </div>
    </div>
  );
};
