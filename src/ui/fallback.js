// Mode de secours sans WebGL : la même information sur une page HTML simple.
import { SECTIONS, renderSection, esc } from './sections.js';
import { mountDemo } from './demo.js';
import { mountSkillFilters } from './filters.js';

export function renderFallback(root, data, assets, sim, reason) {
  document.body.classList.add('fallback');
  root.hidden = false;
  root.innerHTML = `
    <header class="fb-head">
      <h1>${esc(data.profile.nom)}</h1>
      <p class="kicker">${esc(data.profile.role || '')}</p>
      <p class="notice">${esc(reason)}</p>
      <nav aria-label="Sections"><ul>${SECTIONS.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('')}</ul></nav>
    </header>
    ${SECTIONS.map((s) => `
      <section id="${s.id}" class="fb-section" aria-labelledby="h-${s.id}">
        <h2 id="h-${s.id}">${esc(s.title)}</h2>
        ${renderSection(s.id, data, assets)}
      </section>`).join('')}
    <footer class="fb-credit">Site réalisé avec l'aide d'une intelligence artificielle</footer>`;
  mountSkillFilters(root.querySelector('#competences'));
  return mountDemo(root.querySelector('#rl'), sim);
}

export function renderErrors(root, errors) {
  document.body.classList.add('fallback');
  root.hidden = false;
  root.innerHTML = `
    <h1>Le contenu du portfolio contient des erreurs</h1>
    <p>Corrige les fichiers du dossier <code>data/</code> indiqués ci-dessous, puis relance <code>npm run dev</code> ou <code>npm run build</code>.</p>
    <ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`;
}
