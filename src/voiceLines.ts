// Every spoken line in the episode, with a stable id. Shared by the timeline
// (to size beats) and `npm run voice` (to synthesize them with Kokoro).
import {script} from './script.ts';

export type VoiceLine = {id: string; text: string; say: string; voice: string};

/** Turn on-screen text into something TTS reads naturally. */
export const toSpoken = (text: string) => {
  let s = text;
  for (const [from, to] of script.tts.pronounce) {
    s = s.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), to);
  }
  s = s.toLowerCase().replace(/\s+/g, ' ').replace(/\s+([!?.,…])/g, '$1').trim();
  // Sentence case: capitalize the start and after . ! ?
  return s.replace(/(^|[.!?]\s+)([a-z])/g, (_m, p: string, c: string) => p + c.toUpperCase());
};

export const voiceLines = (): VoiceLine[] => {
  const out: VoiceLine[] = [];
  const add = (id: string, text: string, voice: string) => out.push({id, text, say: toSpoken(text), voice});
  const boss = script.boss.voice;
  add('hook', script.boss.hookLine, boss);
  script.boss.introLines.forEach((t, i) => add(`intro-${i}`, t, boss));
  script.rounds.forEach((r, i) => {
    r.lines.forEach((t, j) => add(`r${i}-${j}`, t, r.challenger.voice));
    add(`r${i}-c`, r.comeback, boss);
  });
  script.hero.lines.forEach((t, j) => add(`final-${j}`, t, script.hero.challenger.voice));
  add('final-c', script.hero.comeback, boss);
  add('outro', script.outro.line, script.hero.challenger.voice);
  return out;
};
