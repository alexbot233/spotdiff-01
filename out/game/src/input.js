// Input handling: mouse clicks and keyboard.

import { LEFT_X, RIGHT_X, PANEL_Y, PANEL_W, PANEL_H, SCREENS } from './state.js';
import { getHintButtonRect } from './hud.js';

export function attachInput(canvas, handlers) {
  // handlers: onCanvasClick(pos), onHint(), onStart(), onNext(), onRestart()
  canvas.addEventListener('pointerdown', (e) => {
    const pos = pointerToCanvas(canvas, e);
    handlers.onPointer(pos);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === 'h') {
      e.preventDefault();
      handlers.onHint();
    } else if (key === 'enter' || key === ' ') {
      e.preventDefault();
      handlers.onPrimaryAction();
    }
  });
}

function pointerToCanvas(canvas, e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

// Convert a canvas point to panel-local coordinates if it's inside a panel.
// Returns { side: 'left'|'right', x, y } or null.
export function hitTestPanels(pos) {
  const panels = [
    { side: 'left', ox: LEFT_X, oy: PANEL_Y },
    { side: 'right', ox: RIGHT_X, oy: PANEL_Y },
  ];
  for (const p of panels) {
    if (pos.x >= p.ox && pos.x <= p.ox + PANEL_W && pos.y >= p.oy && pos.y <= p.oy + PANEL_H) {
      return { side: p.side, x: pos.x - p.ox, y: pos.y - p.oy };
    }
  }
  return null;
}

export function hitTestHintButton(pos) {
  const r = getHintButtonRect();
  return pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h;
}

export function hitTestTitlePlay(pos) {
  // match drawTitleScreen button geometry
  const cx = 1280 / 2;
  const cy = 720 / 2 + 20;
  const bw = 240;
  const bh = 54;
  const bx = cx + 40 - bw / 2;
  const by = cy + 95;
  return pos.x >= bx && pos.x <= bx + bw && pos.y >= by && pos.y <= by + bh;
}

export function hitTestLevelCompleteNext(pos, state) {
  const cx = 1280 / 2;
  const cy = 720 / 2 + 10;
  const bw = 260;
  const bh = 52;
  const bx = cx - bw / 2;
  const by = cy + 92;
  return pos.x >= bx && pos.x <= bx + bw && pos.y >= by && pos.y <= by + bh;
}

export function hitTestGameOverRetry(pos) {
  const cx = 1280 / 2;
  const cy = 720 / 2 + 10;
  const bw = 240;
  const bh = 52;
  const bx = cx - bw / 2;
  const by = cy + 85;
  return pos.x >= bx && pos.x <= bx + bw && pos.y >= by && pos.y <= by + bh;
}
