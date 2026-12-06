// Petit agent de Q-learning tabulaire dans un gridworld.
// Il tourne sur l'écran du bureau et dans la section « Projet professionnel ».
import { CSS } from './palette.js';

export function createSim() {
  const W = 9, H = 6, idx = (x, z) => z * W + x;
  const START = idx(0, H - 1), GOAL = idx(W - 1, 0);
  const INIT = [[2, 0], [2, 1], [2, 2], [2, 3], [5, 2], [5, 3], [5, 4], [5, 5], [4, 1]].map(([x, z]) => idx(x, z));
  const TRAPS = new Set([idx(1, 2), idx(7, 1), idx(7, 4)]);
  const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];
  const ALPHA = 0.5, GAMMA = 0.95, MAX_STEPS = 120;
  const S = { W, H, START, GOAL, TRAPS, speed: 'auto', vis: { fx: 0, fz: H - 1, tx: 0, tz: H - 1, a: 1 } };
  let acc = 0;

  S.reset = () => {
    S.walls = new Set(INIT);
    S.Q = new Float32Array(W * H * 4);
    S.state = START; S.episode = 0; S.steps = 0; S.ret = 0; S.eps = 1; S.returns = []; S.successes = [];
    Object.assign(S.vis, { fx: 0, fz: H - 1, tx: 0, tz: H - 1, a: 1 });
  };
  S.maxQ = (s) => Math.max(S.Q[s * 4], S.Q[s * 4 + 1], S.Q[s * 4 + 2], S.Q[s * 4 + 3]);
  S.best = (s) => { let b = 0; for (let a = 1; a < 4; a++) if (S.Q[s * 4 + a] > S.Q[s * 4 + b]) b = a; return b; };
  S.visited = (s) => S.Q[s * 4] !== 0 || S.Q[s * 4 + 1] !== 0 || S.Q[s * 4 + 2] !== 0 || S.Q[s * 4 + 3] !== 0;
  S.successRate = () => (S.successes.length ? Math.round((100 * S.successes.reduce((a, b) => a + b, 0)) / S.successes.length) : 0);

  function greedy(s) {
    let best = -Infinity, ties = [];
    for (let a = 0; a < 4; a++) {
      const q = S.Q[s * 4 + a];
      if (q > best + 1e-9) { best = q; ties = [a]; } else if (Math.abs(q - best) <= 1e-9) ties.push(a);
    }
    return ties[(Math.random() * ties.length) | 0];
  }
  function step() {
    const s = S.state, a = Math.random() < S.eps ? (Math.random() * 4) | 0 : greedy(s);
    const x = s % W, z = (s / W) | 0, nx = x + DX[a], nz = z + DZ[a];
    let ns = s, r = -0.05, done = false;
    if (nx >= 0 && nx < W && nz >= 0 && nz < H && !S.walls.has(idx(nx, nz))) {
      ns = idx(nx, nz); r = -0.01;
      if (ns === GOAL) { r = 1; done = true; } else if (TRAPS.has(ns)) { r = -1; done = true; }
    }
    S.Q[s * 4 + a] += ALPHA * ((done ? r : r + GAMMA * S.maxQ(ns)) - S.Q[s * 4 + a]);
    S.ret += r; S.steps++;
    Object.assign(S.vis, { fx: x, fz: z, tx: ns % W, tz: (ns / W) | 0 });
    S.state = ns;
    if (done || S.steps >= MAX_STEPS) {
      S.returns.push(S.ret); if (S.returns.length > 60) S.returns.shift();
      S.successes.push(ns === GOAL ? 1 : 0); if (S.successes.length > 20) S.successes.shift();
      S.episode++; S.eps = Math.max(0.04, S.eps * 0.95);
      S.state = START; S.steps = 0; S.ret = 0;
      return true;
    }
    return false;
  }
  S.update = (dt) => {
    const mode = S.speed === 'auto' ? (S.eps > 0.3 ? 'fast' : 'slow') : S.speed;
    if (mode === 'turbo') {
      for (let i = 0; i < 300; i++) step();
      const x = S.state % W, z = (S.state / W) | 0;
      Object.assign(S.vis, { fx: x, fz: z, tx: x, tz: z, a: 1 });
      return;
    }
    const interval = mode === 'fast' ? 0.02 : 0.14;
    acc += dt; let n = 0;
    while (acc >= interval && n < 10) {
      acc -= interval; n++;
      if (step()) Object.assign(S.vis, { fx: 0, fz: H - 1, tx: 0, tz: H - 1 });
    }
    if (n >= 10) acc = 0;
    S.vis.a = mode === 'fast' ? 1 : Math.min(1, acc / interval);
  };
  S.toggle = (c) => {
    if (c === START || c === GOAL || TRAPS.has(c)) return;
    if (S.walls.has(c)) S.walls.delete(c);
    else { S.walls.add(c); if (S.state === c) { S.state = START; S.steps = 0; S.ret = 0; } }
    S.eps = Math.max(S.eps, 0.2);
  };
  S.cellAt = (px, py, layout) => {
    const cx = Math.floor((px - layout.ox) / layout.cs), cz = Math.floor((py - layout.oy) / layout.cs);
    return cx >= 0 && cx < W && cz >= 0 && cz < H ? cz * W + cx : -1;
  };
  S.reset();
  return S;
}

const mix = (a, b, t) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
};

/** Dessine la grille (valeurs, politique, agent) dans un contexte 2D. */
export function drawGrid(sim, g, ox, oy, cs, { labels = true } = {}) {
  const { W, H } = sim;
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = z * W + x, px = ox + x * cs, py = oy + z * cs;
    let fill;
    if (sim.walls.has(i)) fill = CSS.wood;
    else if (i === sim.GOAL) fill = CSS.accent;
    else if (sim.TRAPS.has(i)) fill = '#7d3a2c';
    else {
      const v = sim.maxQ(i);
      fill = v >= 0 ? mix('#3a3640', '#f3ece2', Math.min(1, Math.sqrt(v)) * 0.85) : mix('#3a3640', '#7d3a2c', Math.min(1, -v * 1.4));
    }
    const m = cs * 0.06;
    g.fillStyle = fill;
    g.beginPath(); g.roundRect(px + m, py + m, cs - 2 * m, cs - 2 * m, cs * 0.14); g.fill();
    if (!sim.walls.has(i) && i !== sim.GOAL && !sim.TRAPS.has(i) && sim.visited(i)) {
      const ang = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][sim.best(i)];
      g.save(); g.translate(px + cs / 2, py + cs / 2); g.rotate(ang);
      g.fillStyle = sim.maxQ(i) > 0.3 ? 'rgba(46,43,51,0.75)' : 'rgba(243,236,226,0.75)';
      g.beginPath(); g.moveTo(cs * 0.2, 0); g.lineTo(-cs * 0.11, -cs * 0.12); g.lineTo(-cs * 0.11, cs * 0.12); g.closePath(); g.fill();
      g.restore();
    }
  }
  if (labels) {
    g.font = `600 ${Math.round(cs * 0.24)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = CSS.cream; g.fillText('+1', ox + (W - 0.5) * cs, oy + 0.5 * cs);
  }
  const v = sim.vis, e = v.a * v.a * (3 - 2 * v.a);
  const ax = ox + (v.fx + (v.tx - v.fx) * e + 0.5) * cs, ay = oy + (v.fz + (v.tz - v.fz) * e + 0.5) * cs;
  g.fillStyle = 'rgba(217,115,78,0.25)'; g.beginPath(); g.arc(ax, ay, cs * 0.38, 0, Math.PI * 2); g.fill();
  g.fillStyle = CSS.accent; g.beginPath(); g.arc(ax, ay, cs * 0.22, 0, Math.PI * 2); g.fill();
  g.fillStyle = CSS.cream; g.beginPath(); g.arc(ax - cs * 0.06, ay - cs * 0.06, cs * 0.06, 0, Math.PI * 2); g.fill();
}

/** Courbe du retour par épisode. */
export function drawReturns(sim, g, x, y, w, h, color = CSS.accent) {
  const r = sim.returns, lo = -1.6, hi = 1;
  const Y = (v) => y + h - ((Math.max(lo, v) - lo) / (hi - lo)) * h;
  g.strokeStyle = 'rgba(243,236,226,0.25)'; g.setLineDash([4, 5]); g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x, Y(0)); g.lineTo(x + w, Y(0)); g.stroke(); g.setLineDash([]);
  if (r.length < 2) return;
  g.strokeStyle = color; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath();
  r.forEach((v, i) => { const px = x + (i / 59) * w; if (i) g.lineTo(px, Y(v)); else g.moveTo(px, Y(v)); });
  g.stroke();
}
