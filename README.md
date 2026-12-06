# Mon bureau en 3D · portfolio

Portfolio interactif : un bureau construit en 3D avec Three.js. Chaque objet ouvre une section en HTML classique.

| Objet | Section |
|---|---|
| Cadre photo au mur | Bio |
| Carnet et diplôme roulé | Parcours scolaire (timeline antichronologique, comme le CV) |
| Notes autocollantes au mur | Compétences (par catégorie, chacune justifiée) |
| Ordinateur portable | Projets |
| Tableau en liège | Expériences professionnelles et bénévolat |
| Écran (agent de Q-learning en direct) | Projet professionnel : reinforcement learning |
| Clavier de piano (les touches jouent) | Loisirs |
| Carte de visite | Contact |

**Stack :** Vite 5 + JavaScript (sans TypeScript, pour garder le projet simple à modifier), Three.js 0.160 (primitives uniquement, aucun modèle 3D), Vitest pour les tests. Une seule page, pas de backend.

## Démarrer

```bash
npm install
npm run dev       # serveur de développement sur http://localhost:5173
npm test          # vérifie que les fichiers de data/ sont valides
npm run build     # produit le dossier dist/
npm run preview   # sert dist/ en local pour vérifier le build
```

## Mettre à jour le contenu

Tout le contenu se trouve dans `data/`. Il n'y a rien à modifier dans le code.

| Fichier | Contenu |
|---|---|
| `profile.md` | En-tête `clé: valeur` (nom, rôle, email, GitHub, LinkedIn, photo, CV, langues, centres d'intérêt, `contact` = phrase d'introduction de la section Contact), puis la bio en texte libre |
| `education.json` | Parcours scolaire : `etablissement`, `diplome`, `debut`, `fin` (`null` = en cours), `description`, `cours` |
| `skills.json` | Compétences : `name`, `category`, `evidence` |
| `projects.json` | Projets : `nom`, `annee`, `description`, `points`, `technologies`, `url`, `source` |
| `experiences.json` | Expériences : `titre`, `organisation`, `type` (`pro` ou `bénévolat`), `dates`, `missions`, `competences`, `lienMetier` |
| `career.json` | Projet professionnel : `objectif`, `metier`, `competencesRequises`, `plan` |
| `hobbies.json` | Loisirs : `name`, `description` (facultative), `evidence` (lien avec un projet ou le parcours, facultatif) |

Les images et le CV vont dans `public/` (`photo.jpg`, `Yanis_Bouchouari_CV.pdf`).

**Pas de niveau chiffré pour les compétences.** Chaque compétence est justifiée par une ou plusieurs preuves :

```json
{ "name": "PyTorch", "category": "Intelligence artificielle", "evidence": [
  { "type": "projet", "source": "Piano Transcriber", "detail": "réseau convolutif 2D multi-label" }
] }
```

`type` vaut `cours`, `formation`, `certification`, `projet`, `expérience` ou `bénévolat`. Une information absente (`null`, liste vide) n'est simplement pas affichée.

**Ordre d'affichage :** du plus récent au plus ancien, comme dans le CV. Le parcours est trié automatiquement (formation en cours d'abord), les projets par année décroissante, et les expériences suivent l'ordre du fichier `experiences.json` (garde-le antichronologique).

Après une modification : `npm test` puis `npm run build`. Si un fichier est mal formé, le site affiche la liste des erreurs, par exemple :

> `skills.json, élément n°3 « Librosa » : « category » est obligatoire.`

## Déployer sur GitHub Pages

Le build utilise des chemins relatifs (`base: './'`). Le dossier `dist/` fonctionne donc tel quel, quel que soit le nom du dépôt.

**Option 1 : automatique.** Le workflow `.github/workflows/deploy.yml` construit et publie le site à chaque push sur `main`. Il suppose que ce dossier `portfolio/` est la racine du dépôt.
1. Pousse le projet sur GitHub.
2. Dans *Settings → Pages*, choisis la source **GitHub Actions**.

**Option 2 : manuelle.** Lance `npm run build`, puis publie le contenu de `dist/` sur la branche `gh-pages`, ou dans `docs/` avec la source *Deploy from a branch*.

## Sélection des dépôts GitHub

Critère : tous les dépôts **publics** de github.com/YanisBch, sauf le dépôt de configuration du profil (`YanisBch/YanisBch`), plus les projets cités dans le CV. Au 04/12/2026, cela donne 3 projets :
- `piano-transcriber` : dépôt public et CV ;
- `ProgrammationBackEnd` : dépôt public ;
- StudyHelper (`RAG`) : cité dans le CV, mais le dépôt n'est pas accessible publiquement à cette date (le lien renvoie une erreur 404).

Il y a moins de 6 dépôts, donc aucun tri n'a été nécessaire. Au-delà de 8 dépôts, le critère prévu est : dépôts marqués importants dans le CV, puis les plus récents, puis les plus étoilés.

## Sources des données

Les données viennent uniquement du CV (`yanis.bouchouari.CV.pdf`) et des pages publiques GitHub (descriptions, sujets, README). Rien n'a été déduit ni inventé.

Seule exception : les textes `lienMetier` de `experiences.json` sont une proposition de rédaction (le lien entre chaque expérience et le reinforcement learning). Relis-les et adapte-les.

## Structure

```
data/            contenu éditable
public/          photo et CV (copiés tels quels dans dist/)
src/data/        chargement + validation des fichiers (messages d'erreur lisibles)
src/scene/       pièce, objets interactifs, caméra, agent de Q-learning
src/ui/          panneaux, menu, mode de secours, styles
tests/           tests Vitest des données
```

## Accessibilité et performances

- **Menu des sections :** chaque objet a son bouton (navigation au clavier, `Tab` puis `Entrée`). `Échap` ou « Retour au bureau » ramène à la vue d'ensemble.
- **`prefers-reduced-motion` :** pas de glissement de caméra, pas d'inertie de l'orbite, pas d'animation du panneau.
- **Sans WebGL :** la même information s'affiche sur une page HTML simple.
- **Mobile :** panneau en pleine largeur, menu en bas de l'écran, glisser pour tourner et pincer pour zoomer.
- **Poids :** environ 145 Ko compressés (Three.js chargé à part), textures dessinées en canvas, photo de 10 Ko.
