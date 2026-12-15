# CONTEXT: build "Twin Lighthouses" — an original spot-the-difference web game

You are building a competition entry for make.fun's best-spot-the-difference bounty.
Write every file yourself with your write/edit tools. NEVER use shell heredocs, cat >, or
echo > to create files. Do NOT copy the old starter game; design this game fresh.

## The game: "Twin Lighthouses"
A spot-the-difference puzzle game, desktop browser, canvas 1280x720, keyboard+mouse.
Two near-identical hand-drawn (canvas-drawn, procedural, original art) night seaside scenes
side by side: left panel and right panel. Each level has 8 differences placed by a seeded
generator (click on a difference in EITHER panel to mark both). Features required:
- title screen -> play -> level complete -> next level; game over if the timer runs out.
- markers (ring + sparkle animation) on found differences in both panels; unfound ones stay hidden.
- HUD: found counter "5 / 8", timer bar you can feel draining, level number, score.
- hint button (keyboard H or click): briefly pulses one unfound difference, costs score/time.
- wrong click: small penalty, red X flash, screen shake.
- each find: satisfying mark animation + WebAudio blip (oscillator, no audio files).
- 4+ levels with rising difficulty (more differences, subtler changes, shorter timer).
- scenes drawn procedurally from a seed: lighthouse, sea waves, boats, gulls, stars, moon, clouds.
Differences: color changes, missing/extra objects, size flips, position shifts, mirrored details.

## Hard rules (violating any makes the entry invalid)
- Static files under game/ only, entry point game/index.html, ES modules under game/src/.
- No network requests ever; no external fonts/images; sounds synthesized with WebAudio.
- Split the source into files with one clear job each, well named: index.html, src/main.js,
  src/scenes.js, src/differences.js, src/render.js, src/input.js, src/hud.js, src/audio.js,
  src/levels.js, src/state.js. Name functions for what they do.
- Support staged screenshots via URL query: game/index.html?shot=title, ?shot=play (mid-level,
  several differences already found with markers visible, some unfound, counter shown),
  ?shot=found (a just-found difference moment with the mark animation and HUD),
  ?shot=end (level complete screen with score). Implement window.__makeShot(name) hook:
  the harness calls it after load with one of those names and the game jumps to that state.
- Also write repo-root main.ts (Node 22, standard library only): copies game/ and screenshots/
  from beside it to the directory in env MAKEFUN_OUTPUT_DIR with default "/output" (NEVER require
  the env var to exist — default to /output when unset), then writes <out>/dossier.json using
  buildDossier from ./vendor/makefun-game.ts with caps text_max_bytes 163840, screenshots
  {max:4, max_bytes:262144}, game_max_files 993, game_max_bytes 50331648, game_path_max_bytes 1000.
  Model it on the description above; you may read vendor/makefun-game.ts exports and serve.ts.
  It must exit 0 when run as: env -i node main.ts (fresh environment, cwd = repo root).
