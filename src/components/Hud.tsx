import React from 'react';
import {useCurrentFrame} from 'remotion';
import {script, type CharacterDef} from '../script';
import {hudState} from '../state';
import {C, HEAVY, MONO, OUTLINE, LINE, SAFE, lighten, outlinedText} from '../theme';

const Avatar: React.FC<{def: CharacterDef | null; boss?: boolean; left: number}> = ({def, boss, left}) => {
  const color = boss ? script.boss.color : def?.color ?? '#555';
  const label = boss ? '' : def ? (def.kind === 'glyph' ? def.glyph : def.glyph) : '?';
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: 214,
        width: 92,
        height: 92,
        borderRadius: 46,
        background: `linear-gradient(${lighten(color, 0.4)} 50%, ${color} 50%)`,
        border: `${LINE}px solid ${OUTLINE}`,
        boxShadow: `0 6px 0 rgba(0,0,0,0.3)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {boss ? (
        <svg width={70} height={70} viewBox="-35 -35 70 70">
          <circle r={26} fill="#fff" stroke={OUTLINE} strokeWidth={6} />
          <circle r={12} cx={-5} fill={OUTLINE} />
          <circle r={4} cx={-9} cy={-4} fill="#fff" />
          <path d="M -30 -22 L 28 -32" stroke={OUTLINE} strokeWidth={8} strokeLinecap="round" />
        </svg>
      ) : (
        <span style={{...outlinedText(8), fontSize: label.length > 2 ? 34 : 50, lineHeight: 1}}>{label}</span>
      )}
    </div>
  );
};

const Bar: React.FC<{left: number; value: number; ghost: number; flip?: boolean; label: string; color: string}> = ({
  left,
  value,
  ghost,
  flip,
  label,
  color,
}) => {
  const W = 290;
  const fillStyle = (v: number): React.CSSProperties => ({
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: `${Math.max(0, v) * 100}%`,
    [flip ? 'right' : 'left']: 0,
  });
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left,
          top: 200,
          width: W,
          textAlign: flip ? 'right' : 'left',
          ...outlinedText(7),
          fontSize: 32,
          letterSpacing: 2,
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: 'absolute',
          left,
          top: 246,
          width: W,
          height: 40,
          borderRadius: 12,
          background: '#2A1F45',
          border: `${LINE}px solid ${OUTLINE}`,
          overflow: 'hidden',
          boxShadow: '0 6px 0 rgba(0,0,0,0.3)',
          transform: flip ? undefined : 'skewX(-12deg)',
          rotate: flip ? undefined : undefined,
        }}
      >
        <div style={{...fillStyle(ghost), background: '#fff'}} />
        <div
          style={{
            ...fillStyle(value),
            background: `linear-gradient(${lighten(color, 0.45)} 0 45%, ${color} 45% 100%)`,
          }}
        />
      </div>
    </>
  );
};

export const Hud: React.FC = () => {
  const frame = useCurrentFrame();
  const s = hudState(frame);
  const chColor = s.ch < 0.3 ? C.red : '#FFD23F';
  const bossColor = s.boss < 0.3 ? C.red : '#FFD23F';
  return (
    <>
      <Avatar def={s.def} left={SAFE.left} />
      <Bar left={SAFE.left + 100} value={s.ch} ghost={s.chGhost} label="CHALLENGER" color={chColor} />
      <div
        style={{
          position: 'absolute',
          left: SAFE.cx - 60,
          top: 206,
          width: 120,
          textAlign: 'center',
          ...outlinedText(10, '#FFD23F'),
          fontSize: 76,
          lineHeight: 1,
          rotate: '-6deg',
        }}
      >
        VS
      </div>
      <Bar left={SAFE.right - 100 - 290} value={s.boss} ghost={s.bossGhost} flip label="BOSS" color={bossColor} />
      <Avatar def={null} boss left={SAFE.right - 92} />
      <div
        style={{
          position: 'absolute',
          left: SAFE.cx - 130,
          top: 300,
          width: 260,
          height: 46,
          borderRadius: 23,
          background: OUTLINE,
          border: '4px solid #fff',
          color: '#fff',
          fontFamily: HEAVY,
          fontSize: 30,
          letterSpacing: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          scale: String(0.4 + 0.6 * s.pillPop),
          boxShadow: '0 5px 0 rgba(0,0,0,0.3)',
        }}
      >
        {s.pill}
      </div>
      <span style={{display: 'none', fontFamily: MONO}} />
    </>
  );
};
