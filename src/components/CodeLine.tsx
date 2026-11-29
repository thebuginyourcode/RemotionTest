import React from 'react';
import {useCurrentFrame} from 'remotion';
import {codeState} from '../state';
import {C, MONO, OUTLINE, LINE, SAFE, outlinedText} from '../theme';

/** Very small Python highlighter for the typed line. */
const colorFor = (tok: string) => {
  if (/^\d/.test(tok)) return '#FFB86B';
  if (/^["']/.test(tok)) return '#FF8FD0';
  if (/^(==|\*|\+|,)$/.test(tok)) return '#FF6B9A';
  if (/^(math|isclose|sum|str|round)$/.test(tok)) return '#7DE3FF';
  return '#F4F1FF';
};

const tokenize = (s: string) => s.match(/"[^"]*"?|\d+\.?\d*|==|[A-Za-z_]+|\s+|./g) ?? [];

export const CodeLine: React.FC = () => {
  const frame = useCurrentFrame();
  const s = codeState(frame);
  if (!s || s.panel <= 0.001) return null;
  const shown = s.code.slice(0, s.typed);
  const cursorOn = Math.floor(frame / 8) % 2 === 0 || !s.doneTyping;
  const resultColor = s.kind === 'true' ? '#3BEA6B' : s.kind === 'false' ? C.red : '#FF9F43';
  const fontSize = s.code.length > 24 ? 40 : 46;

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          top: 362,
          width: SAFE.right - SAFE.left,
          height: 96,
          borderRadius: 22,
          background: C.codeBg,
          border: `${LINE}px solid ${OUTLINE}`,
          boxShadow: `0 8px 0 rgba(0,0,0,0.35), inset 0 0 0 3px rgba(255,255,255,0.12)`,
          display: 'flex',
          alignItems: 'center',
          paddingLeft: 26,
          fontFamily: MONO,
          fontWeight: 800,
          fontSize,
          whiteSpace: 'pre',
          scale: String(s.panel),
          transformOrigin: '50% 0%',
        }}
      >
        <span style={{color: '#6E6890', marginRight: 16}}>{'>>>'}</span>
        {tokenize(shown).map((t, i) => (
          <span key={i} style={{color: colorFor(t)}}>
            {t}
          </span>
        ))}
        <span
          style={{
            display: 'inline-block',
            width: fontSize * 0.55,
            height: fontSize * 1.05,
            marginLeft: 3,
            background: '#FFD23F',
            opacity: cursorOn ? 1 : 0,
          }}
        />
      </div>
      {s.resultPop > 0 && (
        <div
          style={{
            position: 'absolute',
            left: SAFE.left + 10,
            top: 474,
            fontFamily: MONO,
            fontWeight: 800,
            fontSize: 54,
            color: resultColor,
            WebkitTextStroke: `10px ${OUTLINE}`,
            paintOrder: 'stroke fill',
            textShadow: `0 6px 0 ${OUTLINE}`,
            scale: String(s.resultPop),
            rotate: `${(1 - s.resultPop) * -20}deg`,
            transformOrigin: '0% 50%',
            whiteSpace: 'nowrap',
          }}
        >
          {s.result}
        </div>
      )}
      {s.explainPop > 0 && (
        <div
          style={{
            position: 'absolute',
            left: SAFE.left + 10,
            top: 548,
            maxWidth: SAFE.right - SAFE.left - 20,
            ...outlinedText(9, C.yellow),
            fontSize: s.explain.length > 26 ? 38 : 46,
            letterSpacing: 1,
            whiteSpace: 'nowrap',
            scale: String(s.explainPop),
            translate: `${(1 - s.explainPop) * -60}px 0`,
            transformOrigin: '0% 50%',
          }}
        >
          {s.explain}
        </div>
      )}
    </>
  );
};
