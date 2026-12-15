// Procedural scene drawing for Twin Lighthouses.
// Draws a complete seaside night scene into a panel area.
// All drawing uses panel-local coordinates (0,0 is panel top-left).

import { PANEL_W, PANEL_H } from './state.js';

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export function drawScene(ctx, scene, t) {
  // t = time in seconds (for animation)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();

  drawSky(ctx, scene);
  drawStars(ctx, scene, t);
  drawMoon(ctx, scene);
  drawClouds(ctx, scene, t);
  drawSea(ctx, scene, t);
  drawDistantHills(ctx, scene);
  drawRocks(ctx, scene);
  drawLighthouse(ctx, scene, t);
  drawBuoy(ctx, scene, t);
  drawBoats(ctx, scene, t);
  drawGulls(ctx, scene, t);
  drawForegroundWaves(ctx, scene, t);
  drawVignette(ctx);

  ctx.restore();
}

function drawSky(ctx, scene) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  const h = scene.skyHue;
  g.addColorStop(0, `hsl(${h} 45% 10%)`);
  g.addColorStop(0.35, `hsl(${h + 10} 40% 18%)`);
  g.addColorStop(0.6, `hsl(${h + 20} 35% 22%)`);
  g.addColorStop(0.75, `hsl(${h + 15} 30% 16%)`);
  g.addColorStop(1, `hsl(${h} 35% 8%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

function drawStars(ctx, scene, t) {
  for (const s of scene.stars) {
    const tw = 0.6 + 0.4 * Math.sin(t * 1.8 + s.tw);
    const a = clamp(s.bright * tw, 0.1, 1);
    ctx.fillStyle = `rgba(255, 255, 235, ${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.r > 1.8) {
      ctx.strokeStyle = `rgba(255,255,240,${a * 0.5})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(s.x - s.r * 2.2, s.y);
      ctx.lineTo(s.x + s.r * 2.2, s.y);
      ctx.moveTo(s.x, s.y - s.r * 2.2);
      ctx.lineTo(s.x, s.y + s.r * 2.2);
      ctx.stroke();
    }
  }
}

function drawMoon(ctx, scene) {
  const m = scene.moon;
  const glow = ctx.createRadialGradient(m.x, m.y, m.r * 0.5, m.x, m.y, m.r * 3.2);
  glow.addColorStop(0, `rgba(255, 245, 210, ${0.18 + m.glow})`);
  glow.addColorStop(0.4, 'rgba(255, 240, 190, 0.06)');
  glow.addColorStop(1, 'rgba(255, 240, 190, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.r * 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
  ctx.fillStyle = '#f6f0d5';
  ctx.fill();
  ctx.fillStyle = 'rgba(210, 200, 170, 0.35)';
  [
    [-0.3, -0.2, 0.22],
    [0.25, 0.15, 0.16],
    [0.05, 0.35, 0.12],
    [-0.15, 0.25, 0.1],
  ].forEach(([dx, dy, rr]) => {
    ctx.beginPath();
    ctx.arc(m.x + dx * m.r, m.y + dy * m.r, rr * m.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = `rgba(20, 30, 50, 0.92)`;
  ctx.beginPath();
  ctx.arc(m.x + m.r * m.phase * 1.6, m.y - m.r * 0.05, m.r * 0.98, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 250, 220, 0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.r + 6, 0, Math.PI * 2);
  ctx.stroke();
}

function drawClouds(ctx, scene, t) {
  for (const c of scene.clouds) {
    const drift = Math.sin(t * 0.05 + c.x * 0.01) * 8;
    const x = c.x + drift;
    const y = c.y;
    ctx.fillStyle = `rgba(180, 200, 230, ${c.alpha})`;
    for (let i = 0; i < c.puff; i++) {
      const px = x - c.w * 0.35 + (i / (c.puff - 1 || 1)) * c.w * 0.7;
      const py = y + Math.sin(i * 1.2) * c.h * 0.15;
      const rx = c.w * 0.28 + (i % 2) * c.w * 0.08;
      const ry = c.h * 0.45 + ((i + 1) % 2) * c.h * 0.15;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(220, 235, 255, ${c.alpha * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(x - c.w * 0.1, y - c.h * 0.15, c.w * 0.35, c.h * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, scene, t) {
  const y0 = scene.horizonY;
  const g = ctx.createLinearGradient(0, y0, 0, PANEL_H);
  g.addColorStop(0, '#152a45');
  g.addColorStop(0.3, '#10243f');
  g.addColorStop(0.7, '#0b1a30');
  g.addColorStop(1, '#081425');
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, PANEL_W, PANEL_H - y0);

  const mx = scene.moon.x;
  const refG = ctx.createLinearGradient(0, y0, 0, y0 + 180);
  refG.addColorStop(0, 'rgba(255, 245, 200, 0.18)');
  refG.addColorStop(1, 'rgba(255, 245, 200, 0)');
  ctx.fillStyle = refG;
  ctx.beginPath();
  ctx.moveTo(mx - 18, y0);
  ctx.lineTo(mx + 18, y0);
  ctx.lineTo(mx + 60, y0 + 180);
  ctx.lineTo(mx - 60, y0 + 180);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 18; i++) {
    const yy = y0 + 15 + i * 12;
    const w = 18 + (i % 5) * 10 + Math.sin(t * 1.5 + i) * 6;
    const ox = Math.sin(t * 0.8 + i * 0.7) * 10;
    ctx.fillStyle = `rgba(255, 245, 210, ${0.06 - i * 0.002})`;
    ctx.fillRect(mx - w / 2 + ox, yy, w, 2);
  }

  for (const w of scene.waves) {
    ctx.strokeStyle = `rgba(140, 190, 230, ${w.alpha})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = -10; x <= PANEL_W + 10; x += 8) {
      const yy = w.y + Math.sin((x / w.len) + w.phase + t * 0.6) * w.amp
        + Math.sin((x / (w.len * 0.5)) - t * 0.4) * (w.amp * 0.3);
      if (x === -10) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawDistantHills(ctx, scene) {
  const y = scene.horizonY;
  ctx.fillStyle = '#121f33';
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(0, y - 30);
  ctx.quadraticCurveTo(80, y - 70, 160, y - 35);
  ctx.quadraticCurveTo(240, y - 10, 320, y - 45);
  ctx.quadraticCurveTo(420, y - 75, 520, y - 25);
  ctx.lineTo(PANEL_W, y - 40);
  ctx.lineTo(PANEL_W, y);
  ctx.closePath();
  ctx.fill();
}

function drawRocks(ctx, scene) {
  for (const r of scene.rocks) {
    const g = ctx.createLinearGradient(r.x, r.y - r.h, r.x, r.y + r.h);
    g.addColorStop(0, `rgb(${r.shade + 35}, ${r.shade + 30}, ${r.shade + 28})`);
    g.addColorStop(1, `rgb(${r.shade - 5}, ${r.shade - 8}, ${r.shade - 5})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(r.x - r.w * 0.5, r.y + r.h * 0.4);
    ctx.lineTo(r.x - r.w * 0.35, r.y - r.h * 0.2);
    ctx.quadraticCurveTo(r.x - r.w * 0.1, r.y - r.h * 0.7, r.x + r.w * 0.1, r.y - r.h * 0.5);
    ctx.quadraticCurveTo(r.x + r.w * 0.4, r.y - r.h * 0.6, r.x + r.w * 0.5, r.y);
    ctx.lineTo(r.x + r.w * 0.45, r.y + r.h * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawLighthouse(ctx, scene, t) {
  const L = scene.lighthouse;
  const baseY = L.y;
  const cx = L.x;
  const w = L.width;
  const h = L.height;

  // ground plinth
  ctx.fillStyle = '#4a4a48';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 10, 70, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // tower body
  const bodyGrad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  bodyGrad.addColorStop(0, '#d8d4cc');
  bodyGrad.addColorStop(0.3, '#f2efe8');
  bodyGrad.addColorStop(0.7, '#d0ccc2');
  bodyGrad.addColorStop(1, '#a8a49a');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 - 8, baseY);
  ctx.lineTo(cx - w / 2 + 6, baseY - h);
  ctx.lineTo(cx + w / 2 - 6, baseY - h);
  ctx.lineTo(cx + w / 2 + 8, baseY);
  ctx.closePath();
  ctx.fill();

  // stripes
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 - 8, baseY);
  ctx.lineTo(cx - w / 2 + 6, baseY - h);
  ctx.lineTo(cx + w / 2 - 6, baseY - h);
  ctx.lineTo(cx + w / 2 + 8, baseY);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = L.stripe;
  for (let i = 0; i < 3; i++) {
    const sy = baseY - 40 - i * 60;
    ctx.beginPath();
    ctx.moveTo(cx - w, sy);
    ctx.lineTo(cx + w, sy - 20);
    ctx.lineTo(cx + w, sy + 18);
    ctx.lineTo(cx - w, sy + 38);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // outline
  ctx.strokeStyle = 'rgba(40,40,40,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 - 8, baseY);
  ctx.lineTo(cx - w / 2 + 6, baseY - h);
  ctx.lineTo(cx + w / 2 - 6, baseY - h);
  ctx.lineTo(cx + w / 2 + 8, baseY);
  ctx.closePath();
  ctx.stroke();

  // door
  ctx.fillStyle = L.door;
  ctx.beginPath();
  roundRect(ctx, cx - 12, baseY - 38, 24, 38, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.stroke();
  ctx.fillStyle = '#f2c96a';
  ctx.beginPath();
  ctx.arc(cx + 6, baseY - 18, 2, 0, Math.PI * 2);
  ctx.fill();

  // windows
  for (let i = 0; i < L.windowRows; i++) {
    const wy = baseY - 80 - i * 55;
    const ww = 14;
    const wh = 18;
    ctx.fillStyle = '#1a2a3a';
    ctx.beginPath();
    ctx.moveTo(cx - ww / 2, wy + wh / 2);
    ctx.lineTo(cx - ww / 2, wy - wh / 4);
    ctx.quadraticCurveTo(cx, wy - wh / 2 - 6, cx + ww / 2, wy - wh / 4);
    ctx.lineTo(cx + ww / 2, wy + wh / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 230, 140, 0.75)';
    ctx.beginPath();
    ctx.moveTo(cx - ww / 2 + 2, wy + wh / 2 - 2);
    ctx.lineTo(cx - ww / 2 + 2, wy - wh / 4 + 2);
    ctx.quadraticCurveTo(cx, wy - wh / 2 - 2, cx + ww / 2 - 2, wy - wh / 4 + 2);
    ctx.lineTo(cx + ww / 2 - 2, wy + wh / 2 - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cfc9bf';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - ww / 2, wy + wh / 2);
    ctx.lineTo(cx - ww / 2, wy - wh / 4);
    ctx.quadraticCurveTo(cx, wy - wh / 2 - 6, cx + ww / 2, wy - wh / 4);
    ctx.lineTo(cx + ww / 2, wy + wh / 2);
    ctx.closePath();
    ctx.stroke();
  }

  // gallery
  const galY = baseY - h + 8;
  ctx.fillStyle = '#6a6a68';
  ctx.fillRect(cx - w / 2 - 12, galY, w + 24, 8);
  ctx.fillStyle = '#555553';
  ctx.fillRect(cx - w / 2 - 10, galY + 8, w + 20, 4);
  ctx.strokeStyle = '#8a8a86';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    const rx = cx + i * 10;
    ctx.beginPath();
    ctx.moveTo(rx, galY);
    ctx.lineTo(rx, galY - 14);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 34, galY - 14);
  ctx.lineTo(cx + 34, galY - 14);
  ctx.stroke();

  // lantern room
  const ly = baseY - h;
  ctx.fillStyle = '#d8d4cc';
  ctx.fillRect(cx - 18, ly - 28, 36, 28);
  ctx.fillStyle = L.lightOn ? 'rgba(255, 240, 160, 0.95)' : 'rgba(120, 150, 180, 0.6)';
  ctx.fillRect(cx - 13, ly - 24, 26, 20);
  ctx.strokeStyle = '#7a7a76';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 13, ly - 24, 26, 20);
  ctx.beginPath();
  ctx.moveTo(cx, ly - 24);
  ctx.lineTo(cx, ly - 4);
  ctx.stroke();

  // roof
  ctx.fillStyle = L.roofColor;
  ctx.beginPath();
  ctx.moveTo(cx - 26, ly - 28);
  ctx.lineTo(cx, ly - 58);
  ctx.lineTo(cx + 26, ly - 28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = L.roofColor;
  ctx.beginPath();
  ctx.arc(cx, ly - 60, 4, 0, Math.PI * 2);
  ctx.fill();

  // light beam
  if (L.lightOn) {
    const dir = L.beamDir;
    const beamLen = 220;
    const sweep = Math.sin(t * 0.4) * 0.08;
    ctx.save();
    ctx.globalAlpha = 0.18 + Math.sin(t * 0.6) * 0.03;
    const bg = ctx.createLinearGradient(cx, ly - 14, cx + dir * beamLen, ly - 14 + sweep * beamLen);
    bg.addColorStop(0, 'rgba(255, 245, 180, 0.9)');
    bg.addColorStop(1, 'rgba(255, 245, 180, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 10, ly - 22);
    ctx.lineTo(cx + dir * beamLen, ly - 55 + sweep * beamLen);
    ctx.lineTo(cx + dir * beamLen, ly + 25 + sweep * beamLen);
    ctx.lineTo(cx + dir * 10, ly - 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const lg = ctx.createRadialGradient(cx, ly - 14, 2, cx, ly - 14, 40);
    lg.addColorStop(0, 'rgba(255, 250, 200, 0.7)');
    lg.addColorStop(1, 'rgba(255, 250, 200, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(cx, ly - 14, 40, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawBuoy(ctx, scene, t) {
  const b = scene.buoy;
  if (b.hidden) return;
  const bob = Math.sin(t * 1.6 + b.x * 0.1) * 3;
  const x = b.x;
  const y = b.y + bob;

  ctx.fillStyle = 'rgba(200, 100, 80, 0.15)';
  ctx.fillRect(x - 8, y + 10, 16, 10);

  ctx.fillStyle = '#555';
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 10);
  ctx.lineTo(x + 18, y + 10);
  ctx.lineTo(x + 10, y - 5);
  ctx.lineTo(x - 10, y - 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 5);
  ctx.lineTo(x - 7, y - 35);
  ctx.lineTo(x + 7, y - 35);
  ctx.lineTo(x + 10, y - 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(x - 8, y - 22, 16, 7);

  ctx.strokeStyle = '#888';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 35);
  ctx.lineTo(x - 5, y - 48);
  ctx.moveTo(x + 5, y - 35);
  ctx.lineTo(x + 5, y - 48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - 48, 5, Math.PI, 0);
  ctx.stroke();

  if (b.lit) {
    const pulse = 0.6 + 0.4 * Math.sin(t * 3);
    ctx.fillStyle = `rgba(255, 120, 100, ${0.7 + pulse * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y - 44, 4, 0, Math.PI * 2);
    ctx.fill();
    const lg = ctx.createRadialGradient(x, y - 44, 1, x, y - 44, 18);
    lg.addColorStop(0, `rgba(255, 120, 100, ${0.35 * pulse})`);
    lg.addColorStop(1, 'rgba(255, 120, 100, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(x, y - 44, 18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#664040';
    ctx.beginPath();
    ctx.arc(x, y - 44, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoats(ctx, scene, t) {
  for (const b of scene.boats) {
    const bob = Math.sin(t * 1.2 + b.x * 0.05) * 3;
    const rock = Math.sin(t * 0.9 + b.x * 0.03) * 0.03;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.rotate(rock);
    ctx.scale(b.scale, b.scale);

    // hull
    ctx.fillStyle = b.hull;
    ctx.beginPath();
    ctx.moveTo(-52, 0);
    ctx.lineTo(52, 0);
    ctx.lineTo(38, 18);
    ctx.lineTo(-38, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // hull stripe
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-42, 4, 84, 4);

    // cabin
    ctx.fillStyle = b.cabin;
    ctx.beginPath();
    roundRect(ctx, -18, -22, 36, 22, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.stroke();

    // window
    ctx.fillStyle = b.windowLit ? '#ffe79a' : '#5a6a7a';
    ctx.fillRect(-8, -16, 16, 10);
    ctx.strokeStyle = '#7a7a7a';
    ctx.lineWidth = 1;
    ctx.strokeRect(-8, -16, 16, 10);
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(0, -6);
    ctx.stroke();

    // mast
    ctx.strokeStyle = '#cfc8b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, -22);
    ctx.lineTo(10, -58);
    ctx.stroke();

    // sail (optional)
    if (b.sail) {
      ctx.fillStyle = 'rgba(240, 240, 235, 0.9)';
      ctx.beginPath();
      ctx.moveTo(12, -54);
      ctx.lineTo(12, -26);
      ctx.lineTo(44, -26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.stroke();
    }

    // flag
    ctx.strokeStyle = '#d8d2c8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(10, -58);
    ctx.lineTo(10, -68);
    ctx.stroke();
    ctx.fillStyle = '#e86a5a';
    const fd = b.flagDir;
    ctx.beginPath();
    ctx.moveTo(10, -68);
    ctx.lineTo(10 + 16 * fd, -63);
    ctx.lineTo(10, -58);
    ctx.closePath();
    ctx.fill();

    // small bow light
    ctx.fillStyle = 'rgba(180, 255, 200, 0.8)';
    ctx.beginPath();
    ctx.arc(46, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawGulls(ctx, scene, t) {
  for (const g of scene.gulls) {
    const flap = Math.sin(t * 3.2 + g.wing) * 5 * g.scale;
    const bob = Math.sin(t * 1.1 + g.wing) * 4;
    const x = g.x;
    const y = g.y + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(g.scale * g.flip, g.scale);
    ctx.strokeStyle = 'rgba(240, 245, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 0 + flap);
    ctx.quadraticCurveTo(-7, -4 - flap * 0.2, 0, 0);
    ctx.quadraticCurveTo(7, -4 - flap * 0.2, 14, 0 + flap);
    ctx.stroke();
    // body
    ctx.fillStyle = 'rgba(240,245,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawForegroundWaves(ctx, scene, t) {
  // a few darker foreground wave blobs for depth
  for (let i = 0; i < 3; i++) {
    const y = 520 + i * 28;
    ctx.strokeStyle = `rgba(120, 170, 210, ${0.10 + i * 0.03})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = -10; x <= PANEL_W + 10; x += 10) {
      const yy = y + Math.sin((x / 90) + t * 0.8 + i) * 5 + Math.sin((x / 35) - t * 0.5) * 2;
      if (x === -10) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.25, PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
