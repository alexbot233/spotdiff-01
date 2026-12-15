// Main rendering: panels, markers, particles, and screen overlays.

import { drawScene } from './scenes.js';
import { W, H, PANEL_W, PANEL_H, PANEL_Y, LEFT_X, RIGHT_X, SCREENS } from './state.js';

export function render(ctx, state, sceneLeft, sceneRight, t) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // background
  drawPageBackground(ctx);

  // screen shake
  const shake = state.shake || 0;
  const sx = (Math.random() - 0.5) * shake;
  const sy = (Math.random() - 0.5) * shake;
  ctx.translate(sx, sy);

  drawTitleBar(ctx, state);

  // panels
  drawPanel(ctx, sceneLeft, LEFT_X, PANEL_Y, t, 'LEFT');
  drawPanel(ctx, sceneRight, RIGHT_X, PANEL_Y, t, 'RIGHT');

  // divider label
  drawDivider(ctx);

  // markers and effects in panel space
  drawMarkersAndEffects(ctx, state, t);

  // hint pulse
  drawHintPulse(ctx, state, t);

  // banner
  drawBanner(ctx, state);

  // screen overlays
  if (state.screen === SCREENS.TITLE) drawTitleScreen(ctx, state, t);
  if (state.screen === SCREENS.LEVEL_COMPLETE) drawLevelCompleteScreen(ctx, state, t);
  if (state.screen === SCREENS.GAME_OVER) drawGameOverScreen(ctx, state, t);

  ctx.restore();
}

function drawPageBackground(ctx) {
  // outer background
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a1528');
  g.addColorStop(0.5, '#0d1b33');
  g.addColorStop(1, '#08111f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // subtle decorative stars in margin
  ctx.fillStyle = 'rgba(255,255,220,0.25)';
  const marginStars = [
    [20,30],[40,80],[1240,50],[1220,90],[30,680],[90,650],[1200,660],[1250,620],
    [15,350],[1265,360],[640,20],[640,700]
  ];
  for (const [x,y] of marginStars) {
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTitleBar(ctx, state) {
  // top plaque
  ctx.save();
  ctx.fillStyle = 'rgba(10, 20, 40, 0.6)';
  roundRect(ctx, 340, 10, 600, 46, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 120, 0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 340, 10, 600, 46, 10);
  ctx.stroke();

  ctx.fillStyle = '#f6e7b2';
  ctx.font = 'bold 28px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TWIN LIGHTHOUSES', W / 2, 28);

  ctx.fillStyle = '#9fb6d9';
  ctx.font = '13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('a spot-the-difference mystery', W / 2, 47);
  ctx.restore();
}

function drawPanel(ctx, scene, x, y, t, label) {
  ctx.save();
  ctx.translate(x, y);

  // panel shadow
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#000';
  roundRect(ctx, 0, 0, PANEL_W, PANEL_H, 8);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // clip and draw scene
  ctx.save();
  roundRect(ctx, 0, 0, PANEL_W, PANEL_H, 8);
  ctx.clip();
  drawScene(ctx, scene, t);
  ctx.restore();

  // border
  ctx.strokeStyle = 'rgba(180, 210, 255, 0.35)';
  ctx.lineWidth = 2.5;
  roundRect(ctx, 0, 0, PANEL_W, PANEL_H, 8);
  ctx.stroke();

  // inner line
  ctx.strokeStyle = 'rgba(255, 220, 140, 0.12)';
  ctx.lineWidth = 1;
  roundRect(ctx, 4, 4, PANEL_W - 8, PANEL_H - 8, 6);
  ctx.stroke();

  // label tag
  ctx.fillStyle = 'rgba(10, 18, 35, 0.7)';
  roundRect(ctx, PANEL_W / 2 - 36, PANEL_H - 18, 72, 26, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.25)';
  ctx.stroke();
  ctx.fillStyle = '#d9e8ff';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, PANEL_W / 2, PANEL_H - 5);

  ctx.restore();
}

function drawDivider(ctx) {
  const x = W / 2;
  const top = PANEL_Y + 20;
  const bot = PANEL_Y + PANEL_H - 20;
  const g = ctx.createLinearGradient(0, top, 0, bot);
  g.addColorStop(0, 'rgba(255,210,120,0)');
  g.addColorStop(0.2, 'rgba(255,210,120,0.35)');
  g.addColorStop(0.5, 'rgba(255,210,120,0.55)');
  g.addColorStop(0.8, 'rgba(255,210,120,0.35)');
  g.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x, bot);
  ctx.stroke();

  // diamond
  ctx.fillStyle = '#f3d37a';
  ctx.save();
  ctx.translate(x, (top + bot) / 2);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();
}

function drawMarkersAndEffects(ctx, state, t) {
  // wrong marks
  for (const m of state.wrongMarks) {
    const alpha = clamp(1 - m.age / 0.6, 0, 1);
    const px = (m.side === 'left' ? LEFT_X : RIGHT_X) + m.x;
    const py = PANEL_Y + m.y;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ff5a5a';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    const s = 14;
    ctx.beginPath();
    ctx.moveTo(px - s, py - s);
    ctx.lineTo(px + s, py + s);
    ctx.moveTo(px + s, py - s);
    ctx.lineTo(px - s, py + s);
    ctx.stroke();
    // small label
    ctx.fillStyle = '#ffb0a0';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('nope', px, py + s + 12);
    ctx.restore();
  }

  // found markers (draw on both panels)
  for (const marker of state.markers) {
    drawFoundMarker(ctx, marker, LEFT_X, PANEL_Y, t);
    drawFoundMarker(ctx, marker, RIGHT_X, PANEL_Y, t);
  }

  // particles
  for (const p of state.particles) {
    const a = clamp(1 - p.age / p.life, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
    // sparkle cross for some
    if (p.twinkle) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x - p.size * 2, p.y);
      ctx.lineTo(p.x + p.size * 2, p.y);
      ctx.moveTo(p.x, p.y - p.size * 2);
      ctx.lineTo(p.x, p.y + p.size * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawFoundMarker(ctx, marker, panelX, panelY, t) {
  const x = panelX + marker.x;
  const y = panelY + marker.y;
  const age = marker.age;
  const pop = age < 0.25 ? (1 - Math.pow(1 - age / 0.25, 3)) : 1;
  const pulse = 1 + Math.sin((age + t) * 2) * 0.03;
  const r = marker.r * pop * pulse;

  ctx.save();
  // outer glow
  ctx.strokeStyle = 'rgba(120, 255, 170, 0.25)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, r + 4, 0, Math.PI * 2);
  ctx.stroke();

  // main ring
  ctx.strokeStyle = '#7dffad';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  // inner ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0, Math.PI * 2);
  ctx.stroke();

  // corner ticks
  ctx.strokeStyle = '#caffd8';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.lineTo(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6));
    ctx.stroke();
  }

  // sparkle burst on appear
  if (age < 0.7) {
    const burstA = 1 - age / 0.7;
    ctx.globalAlpha = burstA * 0.8;
    ctx.strokeStyle = '#fff6a8';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 / 8) * i + age * 2;
      const len = 6 + (1 - burstA) * 18;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4));
      ctx.lineTo(x + Math.cos(a) * (r + 4 + len), y + Math.sin(a) * (r + 4 + len));
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawHintPulse(ctx, state, t) {
  const hp = state.hintPulse;
  if (!hp) return;
  const d = state.diffs.find(dd => dd.id === hp.diffId);
  if (!d) return;
  const p = (hp.age % 0.8) / 0.8;
  const alpha = (1 - hp.age / hp.duration) * (0.5 + 0.5 * Math.sin(p * Math.PI * 2));
  for (const panelX of [LEFT_X, RIGHT_X]) {
    const x = panelX + d.x;
    const y = PANEL_Y + d.y;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 0.9);
    ctx.strokeStyle = '#ffd86a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, d.r + 6 + p * 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 216, 106, 0.35)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(x, y, d.r + 10 + p * 10, 0, Math.PI * 2);
    ctx.stroke();
    // arrow hint above
    ctx.fillStyle = '#ffd86a';
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▼', x, y - d.r - 14 - p * 6);
    ctx.restore();
  }
}

function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b) return;
  const t = b.age;
  const dur = b.duration;
  let alpha = 1;
  if (t < 0.2) alpha = t / 0.2;
  else if (t > dur - 0.4) alpha = clamp((dur - t) / 0.4, 0, 1);
  const y = 92 - Math.min(t * 10, 10);

  ctx.save();
  ctx.globalAlpha = alpha * 0.95;
  ctx.fillStyle = 'rgba(10, 20, 40, 0.85)';
  roundRect(ctx, W / 2 - 220, y - 18, 440, 40, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 120, 0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, W / 2 - 220, y - 18, 440, 40, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.text, W / 2, y + 2);
  ctx.restore();
}

function drawTitleScreen(ctx, state, t) {
  // dim panels
  ctx.fillStyle = 'rgba(6, 12, 24, 0.35)';
  ctx.fillRect(0, 0, W, H);

  // center card
  const cx = W / 2;
  const cy = H / 2 + 20;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 22, 42, 0.92)';
  roundRect(ctx, cx - 320, cy - 180, 640, 360, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 120, 0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 320, cy - 180, 640, 360, 18);
  ctx.stroke();

  // decorative lighthouse icon
  drawMiniLighthouse(ctx, cx - 210, cy + 60, t);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8e9b8';
  ctx.font = 'bold 52px "Trebuchet MS", Georgia, serif';
  ctx.fillText('Twin Lighthouses', cx + 40, cy - 100);

  ctx.fillStyle = '#aecdff';
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('A Spot-the-Difference Mystery', cx + 40, cy - 58);

  ctx.fillStyle = '#d7e6ff';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText('Find 8 differences between the two night harbors.', cx + 40, cy - 10);
  ctx.fillText('Click either panel to mark a difference.', cx + 40, cy + 18);
  ctx.fillText('Wrong clicks cost time and score. Use hints wisely.', cx + 40, cy + 46);

  // start button
  const pulse = 1 + Math.sin(t * 3) * 0.03;
  const bw = 240;
  const bh = 54;
  const bx = cx + 40 - bw / 2;
  const by = cy + 95;
  ctx.save();
  ctx.translate(cx + 40, by + bh / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-(cx + 40), -(by + bh / 2));
  const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
  bg.addColorStop(0, '#f5c85a');
  bg.addColorStop(1, '#d89a2a');
  ctx.fillStyle = bg;
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.stroke();
  ctx.fillStyle = '#2a1a08';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText('Play', cx + 40, by + bh / 2 + 1);
  ctx.restore();

  ctx.fillStyle = '#8fa8c8';
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillText('Press Enter or click Play  •  H for hint during play', cx + 40, cy + 168);

  ctx.restore();
}

function drawMiniLighthouse(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  // rocks
  ctx.fillStyle = '#5a5a58';
  ctx.beginPath();
  ctx.ellipse(0, 10, 45, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // tower
  ctx.fillStyle = '#ece8df';
  ctx.beginPath();
  ctx.moveTo(-18, 0); ctx.lineTo(-10, -90); ctx.lineTo(10, -90); ctx.lineTo(18, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e85d4a';
  ctx.fillRect(-14, -30, 28, 12);
  ctx.fillRect(-12, -60, 24, 12);
  // lantern
  ctx.fillStyle = '#ffe080';
  ctx.fillRect(-10, -105, 20, 16);
  // roof
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.moveTo(-16, -105); ctx.lineTo(0, -130); ctx.lineTo(16, -105); ctx.closePath(); ctx.fill();
  // beam
  ctx.globalAlpha = 0.18 + Math.sin(t * 0.8) * 0.05;
  ctx.fillStyle = '#fff4b0';
  ctx.beginPath();
  ctx.moveTo(8, -102); ctx.lineTo(120, -130); ctx.lineTo(120, -80); ctx.lineTo(8, -92); ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLevelCompleteScreen(ctx, state, t) {
  ctx.fillStyle = 'rgba(5, 12, 25, 0.55)';
  ctx.fillRect(0, 0, W, H);

  const cx = W / 2;
  const cy = H / 2 + 10;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 28, 40, 0.94)';
  roundRect(ctx, cx - 300, cy - 170, 600, 340, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 255, 170, 0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 300, cy - 170, 600, 340, 18);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9dffbe';
  ctx.font = 'bold 46px "Trebuchet MS", sans-serif';
  ctx.fillText('Level Complete!', cx, cy - 100);

  ctx.fillStyle = '#e8f4ff';
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillText(`Level ${state.levelIndex + 1} cleared`, cx, cy - 50);

  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd86a';
  ctx.fillText(`Level score: ${state.levelScore}`, cx, cy - 10);
  ctx.fillStyle = '#b9d7ff';
  ctx.fillText(`Total score: ${state.totalScore}`, cx, cy + 24);

  const timeBonus = Math.max(0, Math.ceil(state.timeLeft)) * 10;
  ctx.fillStyle = '#9fd0ff';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText(`Time bonus: +${timeBonus}   Hints used: ${state.hintsUsed}`, cx, cy + 56);

  // next button
  const bw = 260;
  const bh = 52;
  const bx = cx - bw / 2;
  const by = cy + 92;
  const pulse = 1 + Math.sin(t * 3) * 0.02;
  ctx.save();
  ctx.translate(cx, by + bh / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-cx, -(by + bh / 2));
  const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
  bg.addColorStop(0, '#7de6a0');
  bg.addColorStop(1, '#3fb86a');
  ctx.fillStyle = bg;
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.strokeStyle = '#caffd8';
  ctx.lineWidth = 2;
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.stroke();
  ctx.fillStyle = '#0f2a18';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  const isLast = state.levelIndex >= 3; // 4 levels total
  ctx.fillText(isLast ? 'See Final Score' : 'Next Level', cx, by + bh / 2 + 1);
  ctx.restore();

  ctx.fillStyle = '#8fa8c8';
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillText('Press Enter or click to continue', cx, cy + 165);
  ctx.restore();
}

function drawGameOverScreen(ctx, state, t) {
  ctx.fillStyle = 'rgba(20, 8, 10, 0.6)';
  ctx.fillRect(0, 0, W, H);

  const cx = W / 2;
  const cy = H / 2 + 10;
  ctx.save();
  ctx.fillStyle = 'rgba(35, 15, 18, 0.94)';
  roundRect(ctx, cx - 300, cy - 160, 600, 320, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 120, 120, 0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 300, cy - 160, 600, 320, 18);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff9a9a';
  ctx.font = 'bold 48px "Trebuchet MS", sans-serif';
  ctx.fillText('Time\'s Up!', cx, cy - 90);

  ctx.fillStyle = '#f0dede';
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('The tide rolled in before you found them all.', cx, cy - 40);

  ctx.fillStyle = '#ffd86a';
  ctx.font = '24px "Trebuchet MS", sans-serif';
  ctx.fillText(`Total score: ${state.totalScore}`, cx, cy + 10);

  ctx.fillStyle = '#d7c8c8';
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillText(`Found ${state.found.size} / ${state.diffs.length} on level ${state.levelIndex + 1}`, cx, cy + 45);

  // retry button
  const bw = 240;
  const bh = 52;
  const bx = cx - bw / 2;
  const by = cy + 85;
  const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
  bg.addColorStop(0, '#f0a05a');
  bg.addColorStop(1, '#d86a3a');
  ctx.fillStyle = bg;
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd0b0';
  ctx.lineWidth = 2;
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.stroke();
  ctx.fillStyle = '#2a1208';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('Try Again', cx, by + bh / 2 + 1);

  ctx.fillStyle = '#c8a8a8';
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillText('Press Enter or click to retry from level 1', cx, cy + 155);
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
