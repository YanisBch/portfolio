// Filtre de la section Compétences : par catégorie.
export function mountSkillFilters(root) {
  const box = root && root.querySelector('.filters');
  if (!box) return;
  const state = { cat: 'all' };
  const skills = [...root.querySelectorAll('.skill[data-cat]')];
  const groups = [...root.querySelectorAll('.cat-group')];
  const count = box.querySelector('.filter-count');
  const empty = root.querySelector('.filter-empty');

  function apply() {
    let n = 0;
    skills.forEach((s) => {
      const ok = state.cat === 'all' || s.dataset.cat === state.cat;
      s.hidden = !ok;
      if (ok) n++;
    });
    groups.forEach((g) => { g.hidden = !g.querySelector('.skill:not([hidden])'); });
    count.textContent = `${n} compétence${n > 1 ? 's' : ''}${n === skills.length ? '' : ` sur ${skills.length}`}`;
    if (empty) empty.hidden = n > 0;
  }

  box.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-filter]');
    if (!b) return;
    state[b.dataset.filter] = b.dataset.value;
    box.querySelectorAll(`button[data-filter="${b.dataset.filter}"]`).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    apply();
  });
  apply();
}
