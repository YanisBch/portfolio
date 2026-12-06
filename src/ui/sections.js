// Contenu HTML de chaque section, généré à partir des données.
// Une information absente n'est pas affichée (pas de texte de remplacement).
// Les listes datées sont affichées du plus récent au plus ancien, comme dans le CV.

export const SECTIONS = [
  { id: 'bio', title: 'Bio', object: 'Cadre photo au mur' },
  { id: 'parcours', title: 'Parcours scolaire', object: 'Carnet et diplôme' },
  { id: 'competences', title: 'Compétences', object: 'Notes autocollantes' },
  { id: 'projets', title: 'Projets', object: 'Ordinateur portable' },
  { id: 'experiences', title: 'Expériences', object: 'Tableau en liège' },
  { id: 'rl', title: 'Projet professionnel', object: 'Écran' },
  { id: 'loisirs', title: 'Loisirs', object: 'Clavier de piano' },
  { id: 'contact', title: 'Contact', object: 'Carte de visite' },
];

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const has = (v) => v !== null && v !== undefined && !(typeof v === 'string' && !v.trim()) && !(Array.isArray(v) && !v.length);
const para = (v, cls = '') => (has(v) ? `<p${cls ? ` class="${cls}"` : ''}>${esc(v)}</p>` : '');
const list = (items, cls = '') => (has(items) ? `<ul class="${cls}">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '');
const tags = (items) => (has(items) ? `<div class="tags">${items.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : '');
const extLink = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="sr-only"> (nouvel onglet)</span></a>`;

const TYPE_LABEL = { cours: 'Cours', formation: 'Formation', certification: 'Certification', projet: 'Projet', 'expérience': 'Expérience', 'bénévolat': 'Bénévolat' };

function evidenceList(evidence) {
  if (!has(evidence)) return '';
  return `<ul class="evidence">${evidence.map((e) => `
    <li><span class="ev-type ev-${esc(e.type).replace(/[^a-z]/g, '')}">${esc(TYPE_LABEL[e.type] || e.type)}</span>
      <span><strong>${esc(e.source)}</strong>${e.detail ? ` · ${esc(e.detail)}` : ''}</span></li>`).join('')}</ul>`;
}

const years = (e) => `${e.debut}${e.fin === e.debut ? '' : ` – ${e.fin ?? 'en cours'}`}`;

/** Antichronologique : formation en cours d'abord, puis par année de fin puis de début décroissantes. */
export const byRecentEducation = (a, b) => (b.fin ?? Infinity) - (a.fin ?? Infinity) || b.debut - a.debut;
/** Projets : année décroissante, ordre du fichier conservé à année égale. */
export const byRecentProject = (a, b) => (b.annee ?? 0) - (a.annee ?? 0);

export function renderSection(id, data, assets) {
  const p = data.profile;
  switch (id) {
    case 'bio': {
      const facts = [['Recherche', p.recherche], ['Langues', has(p.langues) ? p.langues.join(', ') : null], ["Centres d'intérêt", has(p.interets) ? p.interets.join(', ') : null]].filter(([, v]) => has(v));
      return `
        <div class="bio-head">
          <img src="${esc(assets.photo)}" alt="Portrait de ${esc(p.nom)}" width="112" height="112" loading="lazy">
          <div>
            ${para(p.role, 'kicker')}
            ${para(p.localisation, 'meta')}
          </div>
        </div>
        ${(p.bio || []).map((b) => `<p>${esc(b)}</p>`).join('')}
        ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
        ${assets.cv ? `<p><a class="btn" href="${esc(assets.cv)}" download>Télécharger mon CV (PDF)</a></p>` : ''}`;
    }

    case 'parcours': {
      const items = [...data.education].sort(byRecentEducation);
      return `
        <p class="lead">Mon parcours scolaire, du plus récent au plus ancien.</p>
        <ol class="timeline">${items.map((e) => `
          <li>
            <span class="tl-date">${esc(years(e))}</span>
            <div class="tl-body">
              <h3>${esc(e.diplome)}</h3>
              <p class="meta">${esc(e.etablissement)}${e.lieu ? ` · ${esc(e.lieu)}` : ''}</p>
              ${para(e.description)}
              ${list(e.cours, 'courses')}
            </div>
          </li>`).join('')}
        </ol>`;
    }

    case 'competences': {
      const cats = [];
      data.skills.forEach((s) => { let c = cats.find((k) => k.name === s.category); if (!c) cats.push((c = { name: s.category, items: [] })); c.items.push(s); });
      const btn = (group, value, label, on = false) => `<button type="button" data-filter="${group}" data-value="${esc(value)}" aria-pressed="${on}">${esc(label)}</button>`;
      return `
        <p class="lead">Pas de niveau auto-attribué : chaque compétence est reliée au cours, à la formation, au projet ou à l'expérience qui la justifie.</p>
        <div class="filters">
          <div class="filter-row" role="group" aria-label="Filtrer par catégorie">
            <span class="filter-label">Catégorie</span>
            ${btn('cat', 'all', 'Toutes', true)}${cats.map((c) => btn('cat', c.name, c.name)).join('')}
          </div>
          <p class="filter-count" aria-live="polite">${data.skills.length} compétences</p>
        </div>
        ${cats.map((c) => `
          <section class="cat-group" data-cat="${esc(c.name)}">
            <h3 class="cat">${esc(c.name)}</h3>
            <div class="skills">${c.items.map((s) => `
              <article class="skill" data-cat="${esc(c.name)}">
                <h4>${esc(s.name)}</h4>
                ${evidenceList(s.evidence)}
              </article>`).join('')}
            </div>
          </section>`).join('')}
        <p class="filter-empty" hidden>Aucune compétence ne correspond à ces filtres.</p>`;
    }

    case 'projets':
      return `
        <p class="lead">Projets sélectionnés à partir de mon CV et de mes dépôts GitHub publics, du plus récent au plus ancien.</p>
        <div class="cards">${[...data.projects].sort(byRecentProject).map((pr) => `
          <article class="card">
            ${has(pr.annee) ? `<p class="meta">${esc(pr.annee)}</p>` : ''}
            <h3>${esc(pr.nom)}</h3>
            ${para(pr.description)}
            ${list(pr.points)}
            ${tags(pr.technologies)}
            ${pr.url ? `<p class="card-foot">${extLink(pr.url, 'Voir sur GitHub')}</p>` : ''}
          </article>`).join('')}
        </div>`;

    case 'experiences': {
      // ordre du fichier = ordre du CV (antichronologique) ; le bénévolat vient après les expériences pro
      const sorted = [...data.experiences.filter((x) => x.type === 'pro'), ...data.experiences.filter((x) => x.type === 'bénévolat')];
      return `
        <p class="lead">Mes expériences professionnelles, de la plus récente à la plus ancienne, puis mon engagement bénévole.</p>
        ${sorted.map((x) => `
          <article class="card exp">
            <p class="meta">${[x.type === 'bénévolat' ? 'Bénévolat' : 'Expérience professionnelle', x.dates, x.lieu].filter(has).map(esc).join(' · ')}</p>
            <h3>${esc(x.titre)} · ${esc(x.organisation)}</h3>
            ${para(x.contexte, 'meta')}
            ${list(x.missions)}
            ${has(x.competences) ? `<p class="small-title">Compétences justifiées</p>${tags(x.competences)}` : ''}
            ${x.lienMetier ? `<div class="link-job"><p class="small-title">Lien avec le métier visé</p><p>${esc(x.lienMetier)}</p></div>` : ''}
          </article>`).join('')}`;
    }

    case 'rl': {
      const c = data.career;
      return `
        ${para(c.objectif, 'lead')}
        <figure class="demo">
          <canvas class="demo-canvas" width="900" height="560" role="img" aria-label="Démonstration : un agent de Q-learning apprend à rejoindre la case objectif. Clique sur une case pour ajouter ou retirer un mur."></canvas>
          <div class="demo-bar">
            <button type="button" data-speed="auto" aria-pressed="true">Auto</button>
            <button type="button" data-speed="slow" aria-pressed="false">Lent</button>
            <button type="button" data-speed="turbo" aria-pressed="false">Rapide</button>
            <button type="button" data-reset>Réinitialiser</button>
          </div>
          <figcaption>Ce qui tourne sur l'écran du bureau : un agent de Q-learning tabulaire. Les cases claires ont une forte valeur estimée, les flèches montrent la politique apprise, la case terracotta est l'objectif (+1) et les cases sombres sont des pièges (−1). Clique sur une case pour ajouter un mur.</figcaption>
        </figure>
        <h3>${esc(c.metier.titre)}</h3>
        ${para(c.metier.description)}
        ${tags(c.metier.domaines)}
        <h3>Compétences requises et ce qui les justifie déjà</h3>
        <div class="skills">${[...c.competencesRequises].sort((a, b) => Number(!has(a.evidence)) - Number(!has(b.evidence))).map((r) => `
          <article class="skill ${has(r.evidence) ? '' : 'missing'}">
            <h4>${esc(r.name)}</h4>
            ${has(r.evidence) ? evidenceList(r.evidence) : '<p class="evidence-empty">À acquérir : pas encore vue en cours ni dans un projet</p>'}
          </article>`).join('')}
        </div>
        ${has(c.plan) ? `<h3>Plan d'actions</h3>${list(c.plan)}` : ''}`;
    }

    case 'loisirs':
      return `<ul class="hobby-list">${data.hobbies.map((h) => `<li>${esc(h.name)}</li>`).join('')}</ul>`;

    case 'contact': {
      const rows = [
        ['Email', p.email && `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`],
        ['GitHub', p.github && extLink(p.github, p.github.replace(/^https?:\/\/(www\.)?/, ''))],
        ['LinkedIn', p.linkedin && extLink(p.linkedin, p.linkedin.replace(/^https?:\/\/(www\.)?/, ''))],
        ['Lieu', has(p.localisation) && esc(p.localisation)],
      ].filter(([, v]) => v);
      return `
        ${para(p.contact || p.recherche, 'lead')}
        <ul class="contact">${rows.map(([k, v]) => `<li><span>${k}</span>${v}</li>`).join('')}</ul>
        ${assets.cv ? `<p><a class="btn" href="${esc(assets.cv)}" download>Télécharger mon CV (PDF)</a></p>` : ''}`;
    }

    default:
      return '';
  }
}
