// Panneau HTML affiché par-dessus la scène, et barre de navigation accessible.
import { SECTIONS, renderSection, esc } from './sections.js';
import { mountDemo } from './demo.js';
import { mountSkillFilters } from './filters.js';

export function createNav(navEl, onSelect) {
  const ul = navEl.querySelector('ul');
  ul.innerHTML = SECTIONS.map((s) => `
    <li><button type="button" data-id="${s.id}">
      <span class="nav-label">${esc(s.title)}</span>
      <span class="nav-object">${esc(s.object)}</span>
    </button></li>`).join('');
  ul.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => onSelect(b.dataset.id, b)));
  return {
    setActive(id) {
      ul.querySelectorAll('button').forEach((b) => {
        if (b.dataset.id === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
    },
    button: (id) => ul.querySelector(`[data-id="${id}"]`),
  };
}

export function createPanel(panelEl, data, assets, sim, { onBack, reducedMotion }) {
  const title = panelEl.querySelector('#panel-title');
  const eyebrow = panelEl.querySelector('.panel-eyebrow');
  const body = panelEl.querySelector('.panel-body');
  panelEl.querySelector('[data-back]').addEventListener('click', onBack);
  let demo = null, current = null, hideTimer;

  return {
    get current() { return current; },
    get demo() { return demo; },
    open(id) {
      const s = SECTIONS.find((x) => x.id === id);
      current = id;
      clearTimeout(hideTimer);
      eyebrow.textContent = s.object;
      title.textContent = s.title;
      body.innerHTML = renderSection(id, data, assets);
      body.scrollTop = 0;
      demo = id === 'rl' ? mountDemo(body, sim) : null;
      if (id === 'competences') mountSkillFilters(body);
      panelEl.hidden = false;
      requestAnimationFrame(() => panelEl.classList.add('open'));
      title.focus({ preventScroll: true });
    },
    close() {
      if (!current) return;
      current = null; demo = null;
      panelEl.classList.remove('open');
      hideTimer = setTimeout(() => { panelEl.hidden = true; }, reducedMotion ? 0 : 400);
    },
  };
}
