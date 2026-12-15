// Central game state and constants.

export const W = 1280;
export const H = 720;
export const PANEL_W = 560;
export const PANEL_H = 560;
export const PANEL_Y = 120;
export const LEFT_X = 60;
export const RIGHT_X = 660;
export const PANEL_GAP = RIGHT_X - LEFT_X; // 600

export const SCREENS = {
  TITLE: 'title',
  PLAY: 'play',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'game_over',
};

export function makeInitialState() {
  return {
    screen: SCREENS.TITLE,
    levelIndex: 0,
    score: 0,
    totalScore: 0,
    timeLeft: 0,
    timeMax: 0,
    found: new Set(), // diff ids found
    diffs: [],        // current level differences
    markers: [],      // {x,y,age,kind} for animations (panel-local coords, side-agnostic)
    wrongMarks: [],   // {x,y,age,side}
    particles: [],    // sparkle particles
    hintPulse: null,  // {diffId, age, duration}
    hintsUsed: 0,
    shake: 0,
    shakeDecay: 0,
    lastTime: 0,
    levelScore: 0,
    // shot/debug
    shotMode: null,
    // transition
    banner: null, // {text, age, duration}
  };
}

export function resetForLevel(state, level) {
  state.screen = SCREENS.PLAY;
  state.timeMax = level.time;
  state.timeLeft = level.time;
  state.found = new Set();
  state.markers = [];
  state.wrongMarks = [];
  state.particles = [];
  state.hintPulse = null;
  state.hintsUsed = 0;
  state.shake = 0;
  state.levelScore = 0;
  state.banner = { text: `Level ${state.levelIndex + 1}: ${level.name}`, age: 0, duration: 2.2 };
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
