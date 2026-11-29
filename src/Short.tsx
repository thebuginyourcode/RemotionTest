import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
// import {Audio} from '@remotion/media';
// import {Sequence, staticFile} from 'remotion';
import {script} from './script';
import {beatAt, getSegment} from './timeline';
import {SHELF_SCALE, SHELF_SLOTS, SHELF_Y, bossState, challengerState, shelfState} from './state';
import {Background} from './components/Background';
import {Hud} from './components/Hud';
import {CodeLine} from './components/CodeLine';
import {MoveCallout, RoundBanner, Subtitles, Teaser, TitleStickers} from './components/Overlays';
import {Attack, DigitShield, ImpactFX, Stamp, WhiteFlash, shakeAt} from './components/Combat';
import {Boss} from './components/characters/Boss';
import {Challenger} from './components/characters/Challenger';
import {HEAVY, OUTLINE, LINE, outlinedText} from './theme';

const BossActor: React.FC = () => {
  const frame = useCurrentFrame();
  const s = bossState(frame);
  return <Boss name={script.boss.name} color={script.boss.color} frame={frame} {...s} />;
};

const ChallengerActor: React.FC = () => {
  const frame = useCurrentFrame();
  const s = challengerState(frame);
  if (!s) return null;
  return <Challenger frame={frame} {...s} />;
};

const Shelf: React.FC = () => {
  const frame = useCurrentFrame();
  const {plank, sitters} = shelfState(frame);
  const b = beatAt(frame);
  const {seg} = getSegment(frame);
  const lookX = b?.who === 'boss' ? 1 : -0.4;
  if (plank <= 0.001 && sitters.length === 0) return null;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: SHELF_Y,
          width: 800,
          height: 30,
          borderRadius: 10,
          background: 'linear-gradient(#C98A4B 0 50%, #A86A33 50% 100%)',
          border: `${LINE}px solid ${OUTLINE}`,
          boxShadow: '0 10px 0 rgba(0,0,0,0.3)',
          scale: `${plank} 1`,
          transformOrigin: '0% 50%',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 690,
          top: SHELF_Y - 62,
          ...outlinedText(8, '#fff'),
          fontFamily: HEAVY,
          fontSize: 40,
          background: '#E0383E',
          border: `${LINE - 1}px solid ${OUTLINE}`,
          borderRadius: 12,
          padding: '0 14px',
          rotate: '6deg',
          scale: String(plank),
          whiteSpace: 'nowrap',
        }}
      >
        ≠ NOT EQUAL
      </div>
      {sitters.map((s) => (
        <Challenger
          key={s.index}
          def={s.def}
          x={SHELF_SLOTS[s.index]}
          y={SHELF_Y}
          scale={SHELF_SCALE * s.scale}
          expression={seg.type === 'final' && frame - seg.start > 92 ? 'happy' : 'defeated'}
          look={{x: lookX, y: 0.7}}
          frame={frame}
          blinkOffset={40 + s.index * 23}
          showShadow={false}
        />
      ))}
    </>
  );
};

const Shaker: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const s = shakeAt(frame);
  return <AbsoluteFill style={{translate: `${s.x}px ${s.y}px`}}>{children}</AbsoluteFill>;
};

export const Short: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: script.boss.color, overflow: 'hidden'}}>
      <Shaker>
        <AbsoluteFill style={{scale: '1.03'}}>
          <Background />
        </AbsoluteFill>
        <Shelf />
        <BossActor />
        <ChallengerActor />
        <DigitShield />
        <Attack />
        <Stamp />
        <ImpactFX />
        <TitleStickers />
        <Teaser />
        <RoundBanner />
        <MoveCallout />
        <CodeLine />
        <Hud />
        <Subtitles />
      </Shaker>
      <WhiteFlash />

      {/*
        ── AUDIO SLOTS ─────────────────────────────────────────────────────────
        public/ has no audio yet. Drop these files in and uncomment (plus the
        two imports at the top of this file). Cue frames come from timeline.ts.

        <Audio src={staticFile('music.mp3')} volume={0.12} loop />
        {SFX.whoosh.map((f) => (
          <Sequence key={`whoosh-${f}`} from={f}><Audio src={staticFile('sfx/whoosh.mp3')} /></Sequence>  // round banners
        ))}
        {SFX.hit.map((f) => (
          <Sequence key={`hit-${f}`} from={f}><Audio src={staticFile('sfx/hit.mp3')} /></Sequence>        // FALSE stamps
        ))}
        {SFX.ding.map((f) => (
          <Sequence key={`ding-${f}`} from={f}><Audio src={staticFile('sfx/ding.mp3')} /></Sequence>      // TRUE stamp
        ))}
      */}
    </AbsoluteFill>
  );
};
