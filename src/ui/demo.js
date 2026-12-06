// Démo interactive du Q-learning dans la section « Projet professionnel ».
import { drawGrid, drawReturns } from '../scene/rlSim.js';
import { CSS } from '../scene/palette.js';

export function mountDemo(root, sim) {
  const canvas = root.querySelector('.demo-canvas');
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  const layout = () => {
    const cs = Math.min((canvas.width - 40) / sim.W, (canvas.height - 120) / sim.H);
    return { cs, ox: (canvas.width - cs * sim.W) / 2, oy: 18 };
  };

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const c = sim.cellAt((e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height), layout());
    if (c >= 0) sim.toggle(c);
  });
  const speedBtns = [...root.querySelectorAll('[data-speed]')];
  const syncSpeed = () => speedBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.speed === sim.speed)));
  speedBtns.forEach((b) => b.addEventListener('click', () => { sim.speed = b.dataset.speed; syncSpeed(); }));
  root.querySelector('[data-reset]')?.addEventListener('click', () => sim.reset());
  syncSpeed();

  return {
    draw() {
      const { cs, ox, oy } = layout(), w = canvas.width;
      g.fillStyle = CSS.charcoal; g.fillRect(0, 0, w, canvas.height);
      drawGrid(sim, g, ox, oy, cs);
      const y = oy + cs * sim.H + 24;
      g.textAlign = 'left'; g.textBaseline = 'top';
      [['épisode', sim.episode], ['exploration ε', sim.eps.toFixed(2)], ['succès', `${sim.successRate()} %`]].forEach(([k, v], i) => {
        g.fillStyle = '#a49c92'; g.font = '500 20px system-ui, sans-serif'; g.fillText(k, ox + i * 160, y);
        g.fillStyle = CSS.cream; g.font = '600 30px system-ui, sans-serif'; g.fillText(String(v), ox + i * 160, y + 26);
      });
      drawReturns(sim, g, ox + 500, y + 6, w - ox * 2 - 500, 56);
    },
  };
}
