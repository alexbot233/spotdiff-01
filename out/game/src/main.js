// Twin Lighthouses - main game orchestration.

import { W, H, LEFT_X, RIGHT_X, PANEL_Y, PANEL_W, PANEL_H, SCREENS, makeInitialState, resetForLevel, clamp } from './state.js';
import { LEVELS, DIFFS_PER_LEVEL } from './levels.js';
import { buildScene, buildDifferences, applyDifferences } from './differences.js';
import { render } from './render.js';
import { drawHUD } from './hud.js';
import { attachInput, hitTestPanels, hitTestHintButton, hitTestTitlePlay, hitTestLevelCompleteNext, hitTestGameOverRetry } from './input.js';
import { unlockAudio, sfxFound, sfxWrong, sfxHint, sfxComplete, sfxGameOver, sfxClick } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = makeInitialState();
state.lastTime = 0;

// Current level runtime objects
let baseScene = null;
let rightScene = null;

function currentLevel() {
  return LEVELS[clamp(state.levelIndex, 0, LEVELS.length - 1)];
}

function loadLevel(index) {
  state.levelIndex = clamp(index, 0, LEVELS.length - 1);
  const level = currentLevel();
  baseScene = buildScene(level.seed, state.levelIndex);
  state.diffs = buildDifferences(baseScene, DIFFS_PER_LEVEL, level.subtlety);
  rightScene = applyDifferences(baseScene, state.diffs);
  resetForLevel(state, level);
}

function startGame() {
  state.totalScore = 0;
  state.levelIndex = 0;
  loadLevel(0);
}

function goToTitle() {
  state.screen = SCREENS.TITLE;
  state.levelIndex = 0;
  state.totalScore = 0;
  state.score = 0;
  state.found = new Set();
  state.markers = [];
  state.wrongMarks = [];
  state.particles = [];
  state.hintPulse = null;
  state.diffs = [];
  state.banner = null;
  // Build a pretty background scene for the title
  baseScene = buildScene(LEVELS[0].seed, 0);
  const diffs = buildDifferences(baseScene, DIFFS_PER_LEVEL, LEVELS[0].subtlety);
  // Show a subtle altered right side on title so it feels alive
  rightScene = applyDifferences(baseScene, diffs);
  state.diffs = diffs;
  state.timeMax = LEVELS[0].time;
  state.timeLeft = LEVELS[0].time;
}

function nextLevelOrEnd() {
  if (state.levelIndex + 1 < LEVELS.length) {
    loadLevel(state.levelIndex + 1);
  } else {
    // All levels done - show a final "game over but win" style by reusing level complete screen
    // We'll show a final summary on the level complete screen; keep it simple.
    // Instead, go to title-like end state with score: reuse game over screen message logic by flag.
    // Simpler: go back to title after final screen. We'll handle this by showing level_complete
    // but when already last, clicking next returns to title with score preserved in banner.
    goToTitle();
  }
}

function completeLevel() {
  if (state.screen !== SCREENS.PLAY) return;
  const timeBonus = Math.max(0, Math.ceil(state.timeLeft)) * 10;
  state.levelScore += timeBonus;
  state.totalScore += timeBonus;
  state.screen = SCREENS.LEVEL_COMPLETE;
  state.hintPulse = null;
  sfxComplete();
}

function triggerGameOver() {
  if (state.screen !== SCREENS.PLAY) return;
  state.screen = SCREENS.GAME_OVER;
  state.hintPulse = null;
  sfxGameOver();
}

function spawnFoundParticles(x, y) {
  // x,y in canvas coords
  for (let i = 0; i < 18; i++) {
    const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
    const speed = 40 + Math.random() * 90;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 20,
      age: 0,
      life: 0.6 + Math.random() * 0.4,
      size: 2 + Math.random() * 2.5,
      color: Math.random() > 0.4 ? '#ffe68a' : '#aaffcc',
      twinkle: Math.random() > 0.5,
    });
  }
}

function markDifferenceFound(diff, clickSide, localX, localY) {
  if (state.found.has(diff.id)) return false;
  state.found.add(diff.id);
  const marker = {
    x: diff.x,
    y: diff.y,
    r: Math.max(24, diff.r),
    age: 0,
    kind: 'found',
    diffId: diff.id,
  };
  state.markers.push(marker);

  // particles at both panel positions
  const canvasX = (clickSide === 'left' ? LEFT_X : RIGHT_X) + diff.x;
  const canvasY = PANEL_Y + diff.y;
  spawnFoundParticles(canvasX, canvasY);
  // also mirror particles on other panel for flair
  const otherX = (clickSide === 'left' ? RIGHT_X : LEFT_X) + diff.x;
  spawnFoundParticles(otherX, canvasY);

  const points = 200;
  state.levelScore += points;
  state.totalScore += points;
  state.banner = { text: `Found! +${points}`, age: 0, duration: 0.9 };
  sfxFound();

  if (state.found.size >= state.diffs.length) {
    // Small delay feel: complete immediately but particles/marker still render
    completeLevel();
  }
  return true;
}

function handleWrongClick(localX, localY, side) {
  const level = currentLevel();
  state.wrongMarks.push({ x: localX, y: localY, age: 0, side });
  state.totalScore = Math.max(0, state.totalScore - level.wrongPenaltyScore);
  state.levelScore = Math.max(0, state.levelScore - level.wrongPenaltyScore);
  state.timeLeft = Math.max(0, state.timeLeft - level.wrongPenaltyTime);
  state.shake = 10;
  sfxWrong();
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    triggerGameOver();
  }
}

function tryHitDifference(localPos) {
  // localPos in panel coords {x,y}
  // Find closest unfound diff within its radius (with a small generous padding)
  let best = null;
  let bestDist = Infinity;
  for (const diff of state.diffs) {
    if (state.found.has(diff.id)) continue;
    const dx = localPos.x - diff.x;
    const dy = localPos.y - diff.y;
    const dist = Math.hypot(dx, dy);
    const radius = Math.max(diff.r, 28);
    if (dist <= radius && dist < bestDist) {
      best = diff;
      bestDist = dist;
    }
  }
  return best;
}

function useHint() {
  if (state.screen !== SCREENS.PLAY) return;
  if (state.found.size >= state.diffs.length) return;
  const unfound = state.diffs.filter(d => !state.found.has(d.id));
  if (unfound.length === 0) return;

  // Pick the unfound diff furthest from any already-found marker? Or just first by id for determinism.
  // Use a deterministic but helpful choice: the one with smallest id among unfound.
  unfound.sort((a, b) => a.id - b.id);
  const target = unfound[0];

  const level = currentLevel();
  state.hintsUsed += 1;
  state.totalScore = Math.max(0, state.totalScore - level.hintCostScore);
  state.levelScore = Math.max(0, state.levelScore - level.hintCostScore);
  state.timeLeft = Math.max(0, state.timeLeft - level.hintCostTime);
  state.hintPulse = { diffId: target.id, age: 0, duration: 2.5 };
  state.banner = { text: 'Hint: look for the glow!', age: 0, duration: 1.2 };
  sfxHint();

  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    triggerGameOver();
  }
}

function handlePointer(pos) {
  unlockAudio();

  if (state.screen === SCREENS.TITLE) {
    if (hitTestTitlePlay(pos)) {
      sfxClick();
      startGame();
    }
    return;
  }

  if (state.screen === SCREENS.LEVEL_COMPLETE) {
    if (hitTestLevelCompleteNext(pos, state)) {
      sfxClick();
      if (state.levelIndex + 1 >= LEVELS.length) {
        goToTitle();
      } else {
        nextLevelOrEnd();
      }
    }
    return;
  }

  if (state.screen === SCREENS.GAME_OVER) {
    if (hitTestGameOverRetry(pos)) {
      sfxClick();
      startGame();
    }
    return;
  }

  if (state.screen === SCREENS.PLAY) {
    if (hitTestHintButton(pos)) {
      useHint();
      return;
    }
    const hit = hitTestPanels(pos);
    if (!hit) return;
    const diff = tryHitDifference(hit);
    if (diff) {
      markDifferenceFound(diff, hit.side, hit.x, hit.y);
    } else {
      handleWrongClick(hit.x, hit.y, hit.side);
    }
  }
}

function handlePrimaryAction() {
  unlockAudio();
  if (state.screen === SCREENS.TITLE) { sfxClick(); startGame(); return; }
  if (state.screen === SCREENS.LEVEL_COMPLETE) {
    sfxClick();
    if (state.levelIndex + 1 >= LEVELS.length) { goToTitle(); } else { nextLevelOrEnd(); }
    return;
  }
  if (state.screen === SCREENS.GAME_OVER) { sfxClick(); startGame(); return; }
}

attachInput(canvas, {
  onPointer: handlePointer,
  onHint: () => { unlockAudio(); useHint(); },
  onPrimaryAction: handlePrimaryAction,
});

// --- Update loop ---
let lastTs = 0;
function update(dt, ts) {
  // dt in seconds
  if (state.screen === SCREENS.PLAY) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      triggerGameOver();
    }
  }

  // update markers
  for (const m of state.markers) m.age += dt;
  for (const wm of state.wrongMarks) wm.age += dt;
  state.wrongMarks = state.wrongMarks.filter(m => m.age < 0.7);

  // particles
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.vx *= 0.98;
  }
  state.particles = state.particles.filter(p => p.age < p.life);

  // hint pulse
  if (state.hintPulse) {
    state.hintPulse.age += dt;
    if (state.hintPulse.age >= state.hintPulse.duration) {
      state.hintPulse = null;
    }
  }

  // shake decay
  if (state.shake > 0) {
    state.shake *= Math.pow(0.85, dt * 60);
    if (state.shake < 0.4) state.shake = 0;
  }

  // banner
  if (state.banner) {
    state.banner.age += dt;
    if (state.banner.age >= state.banner.duration) state.banner = null;
  }
}

function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  const tSec = ts / 1000;

  update(dt, ts);

  // ensure scenes exist
  if (!baseScene) goToTitle();

  render(ctx, state, baseScene, rightScene, tSec);
  drawHUD(ctx, state);

  requestAnimationFrame(frame);
}

// --- Screenshot / shot hook ---
function applyShot(name) {
  // Ensure deterministic state for screenshots.
  state.shotMode = name;
  if (name === 'title') {
    goToTitle();
    // settle any animation
    return;
  }

  // For play/found/end we need a level loaded
  startGame();
  // make sure we are in play
  state.screen = SCREENS.PLAY;

  if (name === 'play') {
    // mid-level, several differences already found with markers visible, some unfound, counter shown
    state.timeLeft = 58;
    state.totalScore = 450;
    state.levelScore = 450;
    // Mark first 3 diffs as found
    const toFind = state.diffs.slice(0, 3);
    for (const diff of toFind) {
      state.found.add(diff.id);
      state.markers.push({
        x: diff.x,
        y: diff.y,
        r: Math.max(24, diff.r),
        age: 1.5,
        kind: 'found',
        diffId: diff.id,
      });
    }
    state.banner = { text: 'Find the differences!', age: 0.5, duration: 3.0 };
    state.wrongMarks = [];
    state.particles = [];
    state.hintPulse = null;
    return;
  }

  if (name === 'found') {
    // a just-found difference moment with the mark animation and HUD
    state.timeLeft = 52;
    state.totalScore = 650;
    state.levelScore = 650;
    // Mark first 3 as already found
    const already = state.diffs.slice(0, 3);
    for (const diff of already) {
      state.found.add(diff.id);
      state.markers.push({ x: diff.x, y: diff.y, r: Math.max(24, diff.r), age: 2.0, kind: 'found', diffId: diff.id });
    }
    // Mark 4th as just found (fresh animation)
    const just = state.diffs[3];
    if (just) {
      state.found.add(just.id);
      state.markers.push({ x: just.x, y: just.y, r: Math.max(24, just.r), age: 0.08, kind: 'found', diffId: just.id });
      // Add sparkle particles around it on both panels
      for (const panelX of [LEFT_X, RIGHT_X]) {
        const cx = panelX + just.x;
        const cy = PANEL_Y + just.y;
        for (let i = 0; i < 14; i++) {
          const a = (Math.PI * 2 * i) / 14;
          state.particles.push({
            x: cx + Math.cos(a) * 10,
            y: cy + Math.sin(a) * 10,
            vx: Math.cos(a) * 70,
            vy: Math.sin(a) * 70 - 20,
            age: 0.05,
            life: 0.9,
            size: 2.5,
            color: i % 2 === 0 ? '#ffe68a' : '#b6ffd0',
            twinkle: true,
          });
        }
      }
      state.banner = { text: 'Found! +200', age: 0.1, duration: 1.2 };
    }
    return;
  }

  if (name === 'end') {
    // level complete screen with score
    // Simulate having completed level 1
    state.timeLeft = 34;
    state.levelScore = 1450;
    state.totalScore = 1450;
    state.hintsUsed = 1;
    // mark all found
    for (const diff of state.diffs) {
      state.found.add(diff.id);
      state.markers.push({ x: diff.x, y: diff.y, r: Math.max(24, diff.r), age: 2.0, kind: 'found', diffId: diff.id });
    }
    state.screen = SCREENS.LEVEL_COMPLETE;
    state.banner = null;
    return;
  }
}

window.__makeShot = function(name) {
  try {
    applyShot(name);
    // Render a couple of frames synchronously so the screenshot captures the state.
    // Use a fixed time for determinism.
    const tSec = 1.5;
    if (!baseScene) goToTitle();
    render(ctx, state, baseScene, rightScene, tSec);
    drawHUD(ctx, state);
    // a second paint for good measure
    render(ctx, state, baseScene, rightScene, tSec + 0.016);
    drawHUD(ctx, state);
  } catch (e) {
    console.error('makeShot error', e);
  }
};

// Expose for debugging
window.__gameState = state;

// Boot
goToTitle();
// Honor query param ?shot=...
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Apply after a tick so layout is ready
  window.__makeShot(shot);
}

requestAnimationFrame(frame);
