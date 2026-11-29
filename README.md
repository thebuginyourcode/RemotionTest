# Code Boss Battles — Remotion YouTube Shorts

Personified-code "boss battle" Shorts (1080×1920, 30 fps). Episode 1:
**Why `0.1 + 0.2 == 0.3` is False in Python** → [`out/short.mp4`](out/short.mp4).

## Make a new episode

Edit **only `src/script.ts`**: the topic, title stickers, boss, the four challengers
(glyph, color, Kokoro voice, special move, attack effect, code, result, explanation,
lines), the hero, the outro line, pronunciations and colors.

```bash
npm run voice    # Kokoro TTS: every line → public/voice/*.wav + src/voice.json (durations)
npm run verify   # runs every on-screen snippet in Python and checks the shown result
npm run dev      # Remotion Studio preview
npm run render   # verify + render out/short.mp4
```

Beat lengths follow the real voice clips, so re-run `npm run voice` after changing
any line or voice; the build fails if the Short goes over 34 s. `npm run voice -- --list`
lists Kokoro voices. The first run sets up Kokoro (`tts/setup.sh`: a Python venv plus the
v1.0 ONNX model from GitHub releases, ~120 MB, git-ignored).

## Voice & camera

- **Voices (Kokoro v1.0):** boss `am_onyx`, `0.3` `am_puck`, `sum()` `af_nova`, `str()` `af_bella`,
  `×10` `am_echo`, hero `bm_fable`. `script.tts.pronounce` maps symbols to speech
  (`==` → "double equals"); subtitles keep the original text. Mouths flap only while a clip plays.
- **Camera (`src/camera.ts`):** shots are generated from the beats — wide, boss push-in,
  dutch close-up, challenger close-up, low two-shot, dolly onto the charging gloves,
  tracking pan with the thrown snippet, punch-in on impact, boss close-up, heroic low angle,
  extreme eye close-up, and whip-pans between rounds. Only the stage is filmed; the HUD,
  code line, shelf, banners and subtitles stay fixed in the safe zone.

`npm run stills -- 0 200 760` renders preview JPGs of specific frames to `out/stills/`.

## Layout

| Path | What it is |
|---|---|
| `src/script.ts` | The whole episode script (single source of truth) |
| `src/timeline.ts` | Derives segments, beats (sized from voice clips), subtitles, voice/SFX cues |
| `src/camera.ts` | Virtual camera: shot list + per-frame framing |
| `src/voiceLines.ts`, `tts/`, `scripts/voice.ts` | Kokoro voice pipeline |
| `src/state.ts` | Pure `frame → state` functions (positions, expressions, poses, health, code typing) |
| `src/components/characters/` | `Boss`, `Challenger` and shared parts (block text, eye, mouth, glove). Expressions: `smug`, `shocked`, `happy`, `defeated` |
| `src/components/` | Background, HUD, code line, overlays (subtitles, title, banners), combat FX |
| `public/fonts/` | Lilita One + JetBrains Mono, vendored so renders work offline |

## Audio

Voice lines play automatically. For music/SFX, add `public/music.mp3`, `public/sfx/whoosh.mp3`,
`public/sfx/hit.mp3` and `public/sfx/ding.mp3`, then uncomment the **AUDIO SLOTS**
block in `src/Short.tsx` (and import `SFX` from `./timeline`). Cue frames come from `SFX` in `src/timeline.ts`.

## Rendering in a restricted network

If Remotion can't download its headless browser, point it at a local one:

```bash
npx remotion render Short out/short.mp4 --browser-executable=/path/to/chrome-headless-shell
```
