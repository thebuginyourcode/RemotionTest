# Code Boss Battles — Remotion YouTube Shorts

Personified-code "boss battle" Shorts (1080×1920, 30 fps). Episode 1:
**Why `0.1 + 0.2 == 0.3` is False in Python** → [`out/short.mp4`](out/short.mp4).

## Make a new episode

Edit **only `src/script.ts`**: the topic, title stickers, boss, the four challengers
(glyph, color, special move, attack effect, code, result, explanation, lines),
the hero, the outro line, colors and section timings.

```bash
npm run verify   # runs every on-screen snippet in Python and checks the shown result
npm run dev      # Remotion Studio preview
npm run render   # verify + render out/short.mp4
```

`npm run stills -- 0 200 760` renders preview JPGs of specific frames to `out/stills/`.

## Layout

| Path | What it is |
|---|---|
| `src/script.ts` | The whole episode script (single source of truth) |
| `src/timeline.ts` | Derives segments, subtitle beats, impacts and SFX cue frames from the script |
| `src/state.ts` | Pure `frame → state` functions (positions, expressions, poses, health, code typing) |
| `src/components/characters/` | `Boss`, `Challenger` and shared parts (block text, eye, mouth, glove). Expressions: `smug`, `shocked`, `happy`, `defeated` |
| `src/components/` | Background, HUD, code line, overlays (subtitles, title, banners), combat FX |
| `public/fonts/` | Lilita One + JetBrains Mono, vendored so renders work offline |

## Audio

`public/` has no audio yet. Add `public/music.mp3`, `public/sfx/whoosh.mp3`,
`public/sfx/hit.mp3` and `public/sfx/ding.mp3`, then uncomment the **AUDIO SLOTS**
block (and its two imports) in `src/Short.tsx`. Cue frames come from `SFX` in `src/timeline.ts`.

## Rendering in a restricted network

If Remotion can't download its headless browser, point it at a local one:

```bash
npx remotion render Short out/short.mp4 --browser-executable=/path/to/chrome-headless-shell
```
