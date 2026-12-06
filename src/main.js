import './ui/style.css';
import { loadData } from './data/loader.js';
import { createSim } from './scene/rlSim.js';
import { SECTIONS } from './ui/sections.js';
import { createNav, createPanel } from './ui/panel.js';
import { renderFallback, renderErrors } from './ui/fallback.js';

const BASE = import.meta.env.BASE_URL;
const $ = (s) => document.querySelector(s);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isNarrow = () => window.matchMedia('(max-width: 760px)').matches;
const PANEL_WIDTH = 520;

const { data, errors } = loadData();
let sim, demo = null;

if (errors.length) {
  console.error('Erreurs dans le dossier data/ :\n' + errors.join('\n'));
  renderErrors($('#fallback'), errors);
} else {
  start().catch((e) => {
    console.error(e);
    fallback('La version 3D a rencontré un problème : voici la version simplifiée.');
  });
}

function loopSim() {
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    sim.update(dt);
    if (demo) demo.draw();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function assets() {
  const p = data.profile;
  return { photo: BASE + (p.photo || 'photo.jpg'), cv: p.cv ? BASE + p.cv : null };
}

function fallback(reason) {
  document.querySelectorAll('#scene, #hint, #nav, #panel, #tooltip, #credit').forEach((el) => { el.hidden = true; });
  demo = renderFallback($('#fallback'), data, assets(), sim || (sim = createSim()), reason);
}

async function start() {
  sim = createSim();
  loopSim();
  document.title = `${data.profile.nom} · Mon bureau`;

  const { webglAvailable, createScene } = await import('./scene/createScene.js');
  if (!webglAvailable()) {
    fallback("WebGL n'est pas disponible sur cet appareil : voici la version simplifiée du portfolio.");
    return;
  }

  const tooltip = $('#tooltip');
  let token = 0, lastTrigger = null, scene;

  const panel = createPanel($('#panel'), data, assets(), sim, { onBack: back, reducedMotion });
  const nav = createNav($('#nav'), (id, btn) => select(id, btn));

  async function select(id, trigger) {
    const my = ++token;
    lastTrigger = trigger || nav.button(id);
    nav.setActive(id);
    tooltip.hidden = true;
    if (panel.current && panel.current !== id) { panel.close(); demo = null; scene.setPanelOffset(0); }
    const view = freeArea();
    await scene.focus(id, { distanceScale: view.scale });
    if (my !== token) return; // un autre objet a été choisi pendant le trajet
    panel.open(id);
    document.body.classList.add('section-open');
    demo = panel.demo;
    scene.setPanelOffset(view.offset);
    history.replaceState(null, '', `#${id}`);
  }

  // zone visible entre le menu (à gauche) et le panneau (à droite) : l'objet y est centré
  function freeArea() {
    if (isNarrow()) return { offset: 0, scale: 1 };
    const left = $('#nav').getBoundingClientRect().right + 16;
    const right = window.innerWidth - Math.min(PANEL_WIDTH, window.innerWidth);
    const width = Math.max(200, right - left);
    return { offset: window.innerWidth / 2 - (left + right) / 2, scale: Math.min(2.4, Math.max(1, window.innerWidth / width)) };
  }

  async function back() {
    ++token;
    panel.close(); demo = null;
    document.body.classList.remove('section-open');
    nav.setActive(null);
    scene.setPanelOffset(0);
    history.replaceState(null, '', location.pathname + location.search);
    (lastTrigger || $('#scene')).focus({ preventScroll: true });
    await scene.home();
  }

  scene = createScene($('#scene'), data, sim, {
    reducedMotion,
    photoUrl: assets().photo,
    onSelect: (id) => select(id, null),
    onHover: (id, x, y) => {
      if (!id || panel.current) { tooltip.hidden = true; return; }
      const s = SECTIONS.find((k) => k.id === id);
      tooltip.textContent = `${s.object} → ${s.title}`;
      tooltip.style.transform = `translate(${x + 16}px, ${y + 16}px)`;
      tooltip.hidden = false;
    },
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (panel.current || scene.focused)) { e.preventDefault(); back(); }
  });

  const touch = window.matchMedia('(pointer: coarse)').matches;
  $('#hint').innerHTML = touch
    ? '<b>Touche un objet</b> pour ouvrir sa section · glisse pour tourner · pince pour zoomer'
    : '<b>Clique sur un objet</b> pour ouvrir sa section · fais glisser pour tourner · molette pour zoomer · <kbd>Échap</kbd> pour revenir';

  const start = location.hash.slice(1);
  if (SECTIONS.some((s) => s.id === start)) select(start, null);
}
