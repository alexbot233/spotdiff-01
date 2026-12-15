// Deterministic difference generation and application.
// A "scene" is a plain object of parameters. The left panel renders the base scene.
// The right panel renders the scene with a list of differences applied.
// Each difference has: id, kind, label, x, y, r (hit radius in panel coords), apply(scene)->mutatedCopy

import { PANEL_W, PANEL_H } from './state.js';

function mulberry32(seed) {
  let t = seed >>> 0;
  return function rand() {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)];
}

function shuffle(rand, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// Build a base scene descriptor from a seed. All coordinates are panel-local.
export function buildScene(seed, levelIndex) {
  const rand = mulberry32(seed);
  const skyHue = 210 + Math.floor(rand() * 30); // blue range
  const starCount = 40 + Math.floor(rand() * 30);
  const stars = [];
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: 20 + rand() * (PANEL_W - 40),
      y: 20 + rand() * 260,
      r: 1 + rand() * 2.2,
      tw: rand() * Math.PI * 2,
      bright: 0.6 + rand() * 0.4,
    });
  }
  const clouds = [];
  const cloudCount = 3 + Math.floor(rand() * 2);
  for (let i = 0; i < cloudCount; i++) {
    clouds.push({
      x: 60 + rand() * (PANEL_W - 120),
      y: 70 + rand() * 120,
      w: 90 + rand() * 90,
      h: 28 + rand() * 18,
      puff: 3 + Math.floor(rand() * 3),
      alpha: 0.18 + rand() * 0.12,
    });
  }
  const gulls = [];
  const gullCount = 4;
  for (let i = 0; i < gullCount; i++) {
    gulls.push({
      x: 60 + rand() * (PANEL_W - 120),
      y: 120 + rand() * 180,
      scale: 0.7 + rand() * 0.6,
      flip: rand() > 0.5 ? 1 : -1,
      wing: rand() * Math.PI * 2,
    });
  }
  const boats = [];
  const boatCount = 2;
  for (let i = 0; i < boatCount; i++) {
    boats.push({
      x: 100 + i * 240 + rand() * 60,
      y: 430 + rand() * 40,
      scale: 0.8 + rand() * 0.4,
      hull: pick(rand, ['#b44a3c', '#3f7ea6', '#5a8f5a', '#8a5a3c']),
      cabin: pick(rand, ['#f2e6c9', '#d9d2c0', '#f7d9a8']),
      sail: rand() > 0.4,
      flagDir: rand() > 0.5 ? 1 : -1,
      windowLit: rand() > 0.3,
    });
  }
  // Ensure boats stay in bounds
  boats.forEach(b => { b.x = clamp(b.x, 90, PANEL_W - 120); });

  const moon = {
    x: 420 + rand() * 60,
    y: 90 + rand() * 40,
    r: 28 + rand() * 8,
    phase: 0.25 + rand() * 0.2, // crescent shadow offset
    glow: 0.25 + rand() * 0.1,
  };

  const lighthouse = {
    x: PANEL_W / 2,
    y: 430, // base y (on rocks)
    height: 220,
    width: 58,
    stripe: pick(rand, ['#e85d4a', '#f2a93b', '#5fb3e8']),
    door: '#6b4a2f',
    lightOn: true,
    beamDir: -1, // -1 left, 1 right
    windowRows: 3,
    roofColor: '#3a3f4a',
  };

  const rocks = [];
  for (let i = 0; i < 7; i++) {
    rocks.push({
      x: 120 + i * 55 + rand() * 20,
      y: 455 + rand() * 25,
      w: 50 + rand() * 40,
      h: 20 + rand() * 20,
      shade: 30 + Math.floor(rand() * 25),
    });
  }

  const buoy = {
    x: 120 + rand() * 60,
    y: 470 + rand() * 20,
    color: '#d95b4a',
    lit: true,
  };

  const waves = [];
  for (let i = 0; i < 7; i++) {
    waves.push({
      y: 430 + i * 22,
      amp: 6 + rand() * 6,
      phase: rand() * Math.PI * 2,
      len: 60 + rand() * 40,
      alpha: 0.12 + i * 0.03,
    });
  }

  return {
    seed,
    levelIndex,
    skyHue,
    stars,
    clouds,
    gulls,
    boats,
    moon,
    lighthouse,
    rocks,
    buoy,
    waves,
    horizonY: 420,
  };
}

// Deep clone a scene (plain data only)
export function cloneScene(scene) {
  return JSON.parse(JSON.stringify(scene));
}

// --- Difference generators ---
// Each returns a diff object or null if not applicable.
// All coordinates are panel-local (left panel space).

function diffMoonSize(scene, rand, subtlety) {
  const delta = subtlety >= 2 ? (rand() > 0.5 ? -5 : 5) : (rand() > 0.5 ? -8 : 8);
  const r = scene.moon.r + delta;
  if (r < 18 || r > 45) return null;
  return {
    kind: 'size',
    label: 'moon size',
    x: scene.moon.x,
    y: scene.moon.y,
    r: Math.max(28, scene.moon.r + 10),
    apply(s) { s.moon.r = r; }
  };
}

function diffMoonPhase(scene, rand) {
  const newPhase = clamp(scene.moon.phase + (rand() > 0.5 ? 0.2 : -0.2), 0.05, 0.6);
  return {
    kind: 'mirror',
    label: 'moon phase',
    x: scene.moon.x + scene.moon.r * 0.2,
    y: scene.moon.y,
    r: Math.max(28, scene.moon.r + 8),
    apply(s) { s.moon.phase = newPhase; }
  };
}

function diffStarMissing(scene, rand) {
  const candidates = scene.stars.map((st, i) => ({ st, i })).filter(o => o.st.r > 1.6 && o.st.y < 240);
  if (candidates.length === 0) return null;
  const target = candidates[Math.floor(rand() * candidates.length)];
  return {
    kind: 'missing',
    label: 'missing star',
    key: `star-missing-${target.i}`,
    targetStar: target.i,
    x: target.st.x,
    y: target.st.y,
    r: 22,
    apply(s) { s.stars = s.stars.filter(st => !(Math.abs(st.x - target.st.x) < 0.01 && Math.abs(st.y - target.st.y) < 0.01)); }
  };
}

function diffStarExtra(scene, rand) {
  const x = 60 + rand() * (PANEL_W - 120);
  const y = 40 + rand() * 190;
  return {
    kind: 'extra',
    label: 'extra star',
    x, y, r: 22,
    apply(s) { s.stars = s.stars.concat([{ x, y, r: 2.6, tw: rand() * Math.PI, bright: 1 }]); }
  };
}

function diffCloudShift(scene, rand) {
  if (scene.clouds.length === 0) return null;
  const i = Math.floor(rand() * scene.clouds.length);
  const c = scene.clouds[i];
  const dx = rand() > 0.5 ? 60 : -60;
  return {
    kind: 'position',
    label: 'cloud moved',
    key: `cloud-shift-${i}`,
    targetCloud: i,
    x: c.x + dx * 0.4,
    y: c.y,
    r: Math.max(38, c.w * 0.35),
    apply(s) { if (s.clouds[i]) s.clouds[i].x = clamp(s.clouds[i].x + dx, 70, PANEL_W - 70); }
  };
}

function diffCloudMissing(scene, rand) {
  if (scene.clouds.length < 2) return null;
  const i = Math.floor(rand() * scene.clouds.length);
  const c = scene.clouds[i];
  return {
    kind: 'missing',
    label: 'missing cloud',
    key: `cloud-missing-${i}`,
    targetCloud: i,
    removesCloud: i,
    x: c.x,
    y: c.y,
    r: Math.max(40, c.w * 0.38),
    apply(s) { if (s.clouds[i]) s.clouds = s.clouds.filter((_, idx) => idx !== i); }
  };
}

function diffLighthouseStripe(scene, rand) {
  const colors = ['#e85d4a', '#f2a93b', '#5fb3e8', '#7ddc7a', '#d86ad8'];
  const alt = pick(rand, colors.filter(c => c !== scene.lighthouse.stripe));
  return {
    kind: 'color',
    label: 'lighthouse stripe',
    x: scene.lighthouse.x,
    y: scene.lighthouse.y - 110,
    r: 42,
    apply(s) { s.lighthouse.stripe = alt; }
  };
}

function diffLighthouseBeam(scene) {
  return {
    kind: 'mirror',
    label: 'beam direction',
    x: scene.lighthouse.x + (scene.lighthouse.beamDir * 60),
    y: scene.lighthouse.y - 200,
    r: 50,
    apply(s) { s.lighthouse.beamDir *= -1; }
  };
}

function diffLighthouseDoor(scene, rand) {
  const colors = ['#6b4a2f', '#3f6b4a', '#8a3a3a', '#4a4a7a'];
  const alt = pick(rand, colors.filter(c => c !== scene.lighthouse.door));
  return {
    kind: 'color',
    label: 'door color',
    x: scene.lighthouse.x,
    y: scene.lighthouse.y - 10,
    r: 28,
    apply(s) { s.lighthouse.door = alt; }
  };
}

function diffLighthouseRoof(scene) {
  const alt = scene.lighthouse.roofColor === '#3a3f4a' ? '#7a3a3a' : '#3a3f4a';
  return {
    kind: 'color',
    label: 'roof color',
    x: scene.lighthouse.x,
    y: scene.lighthouse.y - 210,
    r: 30,
    apply(s) { s.lighthouse.roofColor = alt; }
  };
}

function diffBoatHull(scene, rand) {
  if (scene.boats.length === 0) return null;
  const i = Math.floor(rand() * scene.boats.length);
  const b = scene.boats[i];
  const colors = ['#b44a3c', '#3f7ea6', '#5a8f5a', '#8a5a3c', '#c97b2a'];
  const alt = pick(rand, colors.filter(c => c !== b.hull));
  return {
    kind: 'color',
    label: 'boat hull',
    key: `boat-hull-${i}`,
    targetBoat: i,
    x: b.x,
    y: b.y - 10,
    r: 42,
    apply(s) { if (s.boats[i]) s.boats[i].hull = alt; }
  };
}

function diffBoatMissing(scene, rand) {
  if (scene.boats.length < 2) return null;
  const i = Math.floor(rand() * scene.boats.length);
  const b = scene.boats[i];
  return {
    kind: 'missing',
    label: 'missing boat',
    key: `boat-missing-${i}`,
    targetBoat: i,
    removesBoat: i,
    x: b.x,
    y: b.y - 15,
    r: 55,
    apply(s) { if (s.boats[i]) s.boats = s.boats.filter((_, idx) => idx !== i); }
  };
}

function diffBoatFlag(scene, rand) {
  const candidates = scene.boats.map((b, i) => ({ b, i }));
  if (candidates.length === 0) return null;
  const t = candidates[Math.floor(rand() * candidates.length)];
  return {
    kind: 'mirror',
    label: 'boat flag',
    key: `boat-flag-${t.i}`,
    targetBoat: t.i,
    x: t.b.x + 20 * t.b.flagDir,
    y: t.b.y - 48,
    r: 28,
    apply(s) { if (s.boats[t.i]) s.boats[t.i].flagDir *= -1; }
  };
}

function diffBoatWindow(scene, rand) {
  if (scene.boats.length === 0) return null;
  const i = Math.floor(rand() * scene.boats.length);
  const b = scene.boats[i];
  return {
    kind: 'color',
    label: 'boat window',
    key: `boat-window-${i}`,
    targetBoat: i,
    x: b.x - 10,
    y: b.y - 18,
    r: 26,
    apply(s) { if (s.boats[i]) s.boats[i].windowLit = !s.boats[i].windowLit; }
  };
}

function diffBoatSize(scene, rand, subtlety) {
  if (scene.boats.length === 0) return null;
  const i = Math.floor(rand() * scene.boats.length);
  const b = scene.boats[i];
  const factor = subtlety >= 3 ? (rand() > 0.5 ? 1.15 : 0.85) : (rand() > 0.5 ? 1.28 : 0.78);
  return {
    kind: 'size',
    label: 'boat size',
    key: `boat-size-${i}`,
    targetBoat: i,
    x: b.x,
    y: b.y - 10,
    r: 50,
    apply(s) { if (s.boats[i]) s.boats[i].scale = clamp(s.boats[i].scale * factor, 0.5, 1.4); }
  };
}

function diffGullMissing(scene, rand) {
  if (scene.gulls.length < 2) return null;
  const i = Math.floor(rand() * scene.gulls.length);
  const g = scene.gulls[i];
  return {
    kind: 'missing',
    label: 'missing gull',
    key: `gull-missing-${i}`,
    targetGull: i,
    removesGull: i,
    x: g.x,
    y: g.y,
    r: 28,
    apply(s) { if (s.gulls[i]) s.gulls = s.gulls.filter((_, idx) => idx !== i); }
  };
}

function diffGullFlip(scene, rand) {
  if (scene.gulls.length === 0) return null;
  const i = Math.floor(rand() * scene.gulls.length);
  const g = scene.gulls[i];
  return {
    kind: 'mirror',
    label: 'gull flipped',
    key: `gull-flip-${i}`,
    targetGull: i,
    x: g.x,
    y: g.y,
    r: 28,
    apply(s) { if (s.gulls[i]) s.gulls[i].flip *= -1; }
  };
}

function diffGullShift(scene, rand) {
  if (scene.gulls.length === 0) return null;
  const i = Math.floor(rand() * scene.gulls.length);
  const g = scene.gulls[i];
  const dx = rand() > 0.5 ? 45 : -45;
  const dy = rand() > 0.5 ? 25 : -25;
  return {
    kind: 'position',
    label: 'gull moved',
    key: `gull-shift-${i}`,
    targetGull: i,
    x: clamp(g.x + dx * 0.5, 40, PANEL_W - 40),
    y: clamp(g.y + dy * 0.5, 100, 320),
    r: 28,
    apply(s) {
      if (!s.gulls[i]) return;
      s.gulls[i].x = clamp(s.gulls[i].x + dx, 40, PANEL_W - 40);
      s.gulls[i].y = clamp(s.gulls[i].y + dy, 100, 320);
    }
  };
}

function diffBuoyColor(scene, rand) {
  const colors = ['#d95b4a', '#5ad96a', '#f2d24a', '#5ab0f2'];
  const alt = pick(rand, colors.filter(c => c !== scene.buoy.color));
  return {
    kind: 'color',
    label: 'buoy color',
    x: scene.buoy.x,
    y: scene.buoy.y - 10,
    r: 30,
    apply(s) { s.buoy.color = alt; }
  };
}

function diffBuoyMissing(scene) {
  return {
    kind: 'missing',
    label: 'missing buoy',
    x: scene.buoy.x,
    y: scene.buoy.y - 5,
    r: 32,
    apply(s) { s.buoy.hidden = true; }
  };
}

function diffBuoyLit(scene) {
  return {
    kind: 'color',
    label: 'buoy light',
    x: scene.buoy.x,
    y: scene.buoy.y - 28,
    r: 26,
    apply(s) { s.buoy.lit = !s.buoy.lit; }
  };
}

// Build a list of N differences for a scene. Ensures they don't overlap too much
// and don't conflict on the same object in incompatible ways.
export function buildDifferences(scene, count, subtlety) {
  const rand = mulberry32(scene.seed + 99991 + scene.levelIndex * 1013);
  const generators = [
    (s, r) => diffLighthouseStripe(s, r),
    (s) => diffLighthouseBeam(s),
    (s, r) => diffLighthouseDoor(s, r),
    (s) => diffLighthouseRoof(s),
    (s, r) => diffMoonSize(s, r, subtlety),
    (s, r) => diffMoonPhase(s, r),
    (s, r) => diffStarMissing(s, r),
    (s, r) => diffStarExtra(s, r),
    (s, r) => diffCloudShift(s, r),
    (s, r) => diffCloudMissing(s, r),
    (s, r) => diffBoatHull(s, r),
    (s, r) => diffBoatMissing(s, r),
    (s, r) => diffBoatFlag(s, r),
    (s, r) => diffBoatWindow(s, r),
    (s, r) => diffBoatSize(s, r, subtlety),
    (s, r) => diffGullMissing(s, r),
    (s, r) => diffGullFlip(s, r),
    (s, r) => diffGullShift(s, r),
    (s, r) => diffBuoyColor(s, r),
    (s) => diffBuoyMissing(s),
    (s) => diffBuoyLit(s),
  ];

  const pool = shuffle(rand, generators);
  const picked = [];
  const minDist = subtlety >= 3 ? 45 : 55;
  const usedKeys = new Set();
  const removedBoats = new Set();
  const removedGulls = new Set();
  const removedClouds = new Set();
  const removedStars = new Set();

  function conflicts(diff) {
    const key = diff.key || `${diff.label}:${Math.round(diff.x)}:${Math.round(diff.y)}`;
    if (usedKeys.has(key)) return true;
    // prevent targeting an object that was removed, or removing an object already targeted
    if (diff.targetBoat !== undefined) {
      if (removedBoats.has(diff.targetBoat)) return true;
      // don't allow removing a boat that already has another modification
      if (diff.removesBoat !== undefined) {
        for (const p of picked) if (p.targetBoat === diff.targetBoat) return true;
        // removing a lower-index boat would shift higher indices referenced by other diffs
        for (const p of picked) if (p.targetBoat !== undefined && p.targetBoat > diff.targetBoat) return true;
      } else {
        // don't modify a boat that is being removed
        for (const p of picked) if (p.removesBoat === diff.targetBoat) return true;
        // don't modify a higher-index boat if a lower-index boat was already removed (index shift)
        for (const rb of removedBoats) if (rb < diff.targetBoat) return true;
      }
    }
    if (diff.targetGull !== undefined) {
      if (removedGulls.has(diff.targetGull)) return true;
      if (diff.removesGull !== undefined) {
        for (const p of picked) if (p.targetGull === diff.targetGull) return true;
        for (const p of picked) if (p.targetGull !== undefined && p.targetGull > diff.targetGull) return true;
      } else {
        for (const p of picked) if (p.removesGull === diff.targetGull) return true;
        for (const rg of removedGulls) if (rg < diff.targetGull) return true;
      }
    }
    if (diff.targetCloud !== undefined) {
      if (removedClouds.has(diff.targetCloud)) return true;
      if (diff.removesCloud !== undefined) {
        for (const p of picked) if (p.targetCloud === diff.targetCloud) return true;
        for (const p of picked) if (p.targetCloud !== undefined && p.targetCloud > diff.targetCloud) return true;
      } else {
        for (const p of picked) if (p.removesCloud === diff.targetCloud) return true;
        for (const rc of removedClouds) if (rc < diff.targetCloud) return true;
      }
    }
    if (diff.targetStar !== undefined) {
      if (removedStars.has(diff.targetStar)) return true;
      // star removal also shifts indices; be conservative
      if (diff.label === 'missing star') {
        for (const p of picked) if (p.targetStar !== undefined && p.targetStar > diff.targetStar) return true;
      } else {
        for (const rs of removedStars) if (rs < diff.targetStar) return true;
      }
    }
    // avoid two diffs that affect same semantic key/label target
    if (diff.label === 'buoy light' && picked.some(p => p.label === 'missing buoy')) return true;
    if (diff.label === 'missing buoy' && picked.some(p => p.label === 'buoy light' || p.label === 'buoy color')) return true;
    if (diff.label === 'buoy color' && picked.some(p => p.label === 'missing buoy')) return true;
    return false;
  }

  function markUsed(diff) {
    const key = diff.key || `${diff.label}:${Math.round(diff.x)}:${Math.round(diff.y)}`;
    usedKeys.add(key);
    // Also mark the semantic label+target combo to prevent duplicates like two hull changes same boat
    if (diff.targetBoat !== undefined) usedKeys.add(`boat-${diff.targetBoat}-${diff.kind}-${diff.label}`);
    if (diff.targetGull !== undefined) usedKeys.add(`gull-${diff.targetGull}-${diff.label}`);
    if (diff.targetCloud !== undefined) usedKeys.add(`cloud-${diff.targetCloud}-${diff.label}`);
    if (diff.targetStar !== undefined) usedKeys.add(`star-${diff.targetStar}-${diff.label}`);
    if (diff.removesBoat !== undefined) removedBoats.add(diff.removesBoat);
    if (diff.removesGull !== undefined) removedGulls.add(diff.removesGull);
    if (diff.removesCloud !== undefined) removedClouds.add(diff.removesCloud);
    if (diff.targetStar !== undefined && diff.label === 'missing star') removedStars.add(diff.targetStar);
  }

  for (const gen of pool) {
    if (picked.length >= count) break;
    const diff = gen(scene, rand);
    if (!diff) continue;
    if (diff.x < 40 || diff.x > PANEL_W - 40 || diff.y < 40 || diff.y > PANEL_H - 40) continue;
    if (conflicts(diff)) continue;
    const tooClose = picked.some(p => Math.hypot(p.x - diff.x, p.y - diff.y) < minDist);
    if (tooClose) continue;
    diff.id = picked.length;
    picked.push(diff);
    markUsed(diff);
  }

  // Fallback: add extra stars (non-conflicting) if needed.
  let guard = 0;
  while (picked.length < count && guard < 80) {
    guard++;
    const d = diffStarExtra(scene, rand);
    if (!d) continue;
    d.x = 60 + ((picked.length * 73 + guard * 19) % (PANEL_W - 120));
    d.y = 60 + ((picked.length * 41 + guard * 11) % 180);
    d.key = `star-extra-${guard}-${Math.round(d.x)}-${Math.round(d.y)}`;
    if (conflicts(d)) continue;
    const tooClose = picked.some(p => Math.hypot(p.x - d.x, p.y - d.y) < minDist);
    if (tooClose) continue;
    d.id = picked.length;
    picked.push(d);
    markUsed(d);
  }

  return picked.slice(0, count);
}

export function applyDifferences(scene, diffs) {
  const modified = cloneScene(scene);
  for (const d of diffs) {
    d.apply(modified);
  }
  return modified;
}
