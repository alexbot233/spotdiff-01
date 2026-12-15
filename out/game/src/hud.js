// HUD drawing: timer bar, counters, score, hint button.
// Drawn in screen coordinates (top area and around panels).

import { W, H, PANEL_Y, LEFT_X, RIGHT_X, PANEL_W, SCREENS, formatTime, clamp } from './state.js';
import { LEVELS, DIFFS_PER_LEVEL } from './levels.js';

export function drawHUD(ctx, state) {
  if (state.screen === SCREENS.TITLE) return;

  drawScorePill(ctx, state);
  drawLevelPill(ctx, state);
  drawFoundCounter(ctx, state);
  drawTimerBar(ctx, state);
  drawHintButton(ctx, state);
  drawBottomHelp(ctx, state);
}

function drawScorePill(ctx, state) {
  const x = 70;
  const y = 78;
  pill(ctx, x, y, 170, 34);
  ctx.fillStyle = '#9fb6d9';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SCORE', x + 14, y + 11);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(state.totalScore), x + 156, y + 18);
}

function drawLevelPill(ctx, state) {
  const x = W - 240;
  const y = 78;
  pill(ctx, x, y, 170, 34);
  const levelNum = Math.min(state.levelIndex + 1, LEVELS.length);
  const name = LEVELS[Math.min(state.levelIndex, LEVELS.length - 1)].name;
  ctx.fillStyle = '#9fb6d9';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`LEVEL ${levelNum}/${LEVELS.length}`, x + 14, y + 11);
  ctx.fillStyle = '#d9ecff';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(name, x + 158, y + 22);
}

function drawFoundCounter(ctx, state) {
  const x = W / 2 - 80;
  const y = 72;
  pill(ctx, x, y, 160, 44, 'rgba(20, 45, 40, 0.75)', 'rgba(120, 255, 170, 0.35)');
  const found = state.found.size;
  const total = DIFFS_PER_LEVEL;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9fd8b8';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillText('FOUND', W / 2, y + 11);
  ctx.fillStyle = '#dfffee';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText(`${found} / ${total}`, W / 2, y + 30);

  // little pips
  const pipY = y + 48;
  const totalW = total * 14;
  const startX = W / 2 - totalW / 2 + 5;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(startX + i * 14, pipY, 4, 0, Math.PI * 2);
    if (i < found) {
      ctx.fillStyle = '#7dffad';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(120, 150, 170, 0.35)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(150, 180, 200, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function drawTimerBar(ctx, state) {
  const x = 260;
  const y = 96;
  const w = W - 520;
  const h = 16;
  const ratio = state.timeMax > 0 ? clamp(state.timeLeft / state.timeMax, 0, 1) : 0;

  // label
  ctx.fillStyle = '#9fb6d9';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TIME', x, y - 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = ratio < 0.2 ? '#ff9a8a' : '#d9ecff';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText(formatTime(state.timeLeft), x + w, y - 10);

  // track
  ctx.fillStyle = 'rgba(10, 20, 35, 0.8)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 170, 210, 0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();

  // fill
  const fillW = Math.max(0, (w - 4) * ratio);
  if (fillW > 0) {
    let c1, c2;
    if (ratio > 0.5) { c1 = '#6fe0a0'; c2 = '#3fb87a'; }
    else if (ratio > 0.25) { c1 = '#f2c86a'; c2 = '#d89a3a'; }
    else { c1 = '#ff8a7a'; c2 = '#d85a4a'; }

    // urgency pulse when low
    const pulse = ratio < 0.2 ? (0.85 + 0.15 * Math.sin(perfNow() * 0.008)) : 1;
    ctx.save();
    ctx.globalAlpha = pulse;
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    roundRect(ctx, x + 2, y + 2, fillW, h - 4, 6);
    ctx.fill();

    // gloss
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, x + 2, y + 2, fillW, (h - 4) / 2, 6);
    ctx.fill();
    ctx.restore();
  }

  // tick marks
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const tx = x + (w * i) / 4;
    ctx.beginPath();
    ctx.moveTo(tx, y + 2);
    ctx.lineTo(tx, y + h - 2);
    ctx.stroke();
  }
}

function perfNow() {
  return (typeof performance !== 'undefined' ? performance.now() : Date.now());
}

export function getHintButtonRect() {
  // keep in sync with drawHintButton
  return { x: W / 2 - 60, y: 694, w: 120, h: 22 };
}

function drawHintButton(ctx, state) {
  const r = getHintButtonRect();
  const hover = false;
  ctx.save();
  const canUse = state.screen === SCREENS.PLAY && state.found.size < DIFFS_PER_LEVEL && state.timeLeft > 0;
  ctx.fillStyle = canUse ? 'rgba(60, 50, 20, 0.8)' : 'rgba(40, 40, 45, 0.6)';
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = canUse ? 'rgba(255, 210, 100, 0.6)' : 'rgba(140,140,140,0.3)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.stroke();

  ctx.fillStyle = canUse ? '#ffd86a' : '#888';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HINT (H)  -score', r.x + r.w / 2, r.y + r.h / 2 + 0.5);
  ctx.restore();
}

function drawBottomHelp(ctx, state) {
  if (state.screen !== SCREENS.PLAY) return;
  ctx.fillStyle = 'rgba(170, 195, 225, 0.6)';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Click a difference on either side  •  H or Hint button for a clue  •  Wrong clicks cost time', W / 2, 688);
}

function pill(ctx, x, y, w, h, fill = 'rgba(12, 24, 45, 0.75)', stroke = 'rgba(140, 170, 210, 0.25)') {
  ctx.save();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
