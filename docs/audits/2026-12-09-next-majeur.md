# Migration majeure Next — 9 décembre 2026

## Résultat et périmètre

**S01 corrigé dans cette branche ; aucune mise en production effectuée.**
Mission Pilotage exécutée sur YogaPro7, branche `codex/next-majeur-20261209`,
depuis `9ce42fc` (`origin/codex/securite-20261209` au départ).
Le GO de Damien autorise Next 15.5.29, React 19 et Lucide 0.397.0 avec
conservation des six anciens tracés. Ce rapport complète le
[rapport de sécurité précédent](2026-12-09-securite-corrections.md) pour S01 ;
les autres constats ne sont pas déclarés résolus.

L'[avis officiel GHSA-p293-qw3h-jr36](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36),
consulté le 9 décembre 2026, affecte Next `>=13.4 <15.5.24` sur les serveurs
utilisant un système de fichiers Windows. Son premier correctif est 15.5.24 :
**15 est donc la plus petite majeure corrigée**. La cible autorisée **15.5.29**
dépasse ce plancher et reprend celle du chantier de sécurité. L'OS du serveur
déployé et une éventuelle exploitation n'ont pas été établis.

## Versions réellement verrouillées

| Paquet | Avant | Après |
| --- | --- | --- |
| Next | 14.2.35 | **15.5.29** |
| React / React DOM | 18.3.1 | **19.3.1** |
| eslint-config-next | 14.2.35 | **15.5.29** |
| @types/react | 18.3.27 | **19.3.3** |
| @types/react-dom | 18.3.7 | **19.3.0** |
| lucide-react | 0.356.0 | **0.397.0** |
| ESLint | 8.57.1 | 8.57.1 |
| TypeScript | 5.9.3 | 5.9.3 |
| @types/node | 20.19.30 | 20.19.30 |

Les sept déclarations migrées sont épinglées. `package-lock.json` a été
régénéré par npm, sans override, `--force` ni `--legacy-peer-deps` :

```powershell
npm.cmd install --save-exact --ignore-scripts --no-audit --no-fund next@15.5.29 react@19.3.1 react-dom@19.3.1 lucide-react@0.397.0 eslint-config-next@15.5.29 @types/react@19.3.3 @types/react-dom@19.3.0
npm.cmd ci --ignore-scripts --no-audit --no-fund
```

Installation initiale : code 0, 108 paquets ajoutés, 33 retirés, 17 changés.
npm a émis des avertissements de résolution concernant l'ancien couple
React/React DOM pendant son remplacement. La réinstallation depuis le verrou
réussit ensuite, code 0, **538 paquets ajoutés**. `npm.cmd ls --all --json`
retourne le code 0 sans dépendance invalide ; après `npm ci`, son JSON signale
toutefois deux entrées optionnelles surnuméraires, détaillées dans les limites.
Les avertissements de dépréciation
d'outils existants restent visibles ; aucun script de cycle de vie exécuté.

## Adaptations et préservation du rendu

Migration suivant le [guide officiel Next 15](https://nextjs.org/docs/app/guides/upgrading/version-15)
et le [guide React 19](https://react.dev/blog/2024/04/25/react-19-upgrade-guide).
Le codemod officiel `next-async-request-api` du paquet `@next/codemod@15.5.29`
a été exécuté sur `src/app` avec le runner jscodeshift en mode `runInBand` :
**32 fichiers examinés, 3 modifiés, 29 inchangés, 0 erreur**.
Le paquet et les scripts d'exécution restent dans le dossier temporaire externe.

- Les pages détail biens, lots et locataires typent désormais `params` en
  `Promise` et l'attendent avant tout accès. Aucun marqueur codemod non résolu
  ni cast `UnsafeUnwrapped`.
- Le dashboard attendait déjà `searchParams`. Aucun usage de `cookies`,
  `headers`, `draftMode` ni de fetch serveur à migrer. `/api/alerts` conserve
  son mode `force-dynamic` ; le fetch de la barre supérieure est côté client.
  Le nouveau comportement du cache de navigation de Next 15 reste à recetter.
- `next/font/google` avec Inter, `next/image`, les domaines d'images autorisés
  et l'image Open Graph sont conservés. Aucun runtime ou paramètre de
  configuration retiré n'a été trouvé.
- `tsconfig.json` explicite `target: ES2017`, valeur proposée par Next 15
  pendant sa vérification TypeScript.
- `LegacyIcons.ts` conserve les anciens tracés de **Compass, FileQuestion,
  Home, PiggyBank, Save et Wallet**, avec `createLucideIcon` du nouveau paquet
  et sa licence ISC. Tous leurs imports produit sont redirigés vers ce module
  client. La classe `lucide-home` reste conservée malgré le renommage amont.
- Un test compare les **44 SVG utilisés avant migration** à des empreintes
  SHA-256 obtenues depuis le paquet npm 0.356.0 : tracés, attributs et classes,
  avec seule normalisation des espaces de classes. Les 44 comparaisons passent.

Le JSX, les textes, les styles, les données métier et les migrations n'ont
pas été modifiés. Relecture indépendante du verrou, des paramètres, des
imports et de la compatibilité React effectuée sans exécution supplémentaire.

## Qualification locale

Node **22.12.0**, npm **11.3.0**. Contrôles en série, avec
`NODE_OPTIONS=--max-old-space-size=1536`. Vitest utilise un worker unique.
**Un seul build complet a été lancé**, après lint, typecheck et tests réussis.

Les commandes s'exécutent depuis la copie de validation dans
`C:/Users/credo/Code/_pilotage/tmp/les-clefs-next-majeur-20261209/validation/`.
Elle contient les sources, le modèle de types, les fichiers publics et les
configurations nécessaires, avec une jonction vers `node_modules`, **sans
fichier `.env*`**. Les 129 fichiers copiés sont comparés par SHA-256 au dépôt.
Un wrapper de configuration présent uniquement dans cette copie active
`experimental.cpus: 1`, `webpackBuildWorker` et `webpackMemoryOptimizations`
pour contenir les ressources ; `next.config.mjs` du dépôt est inchangé.
Télémétrie désactivée, `RAYON_NUM_THREADS=1`, `UV_THREADPOOL_SIZE=1` au build.
Les deux variables d'URL sont factices : `NEXT_PUBLIC_APP_URL=https://example.invalid`
et `VERCEL_URL=example.invalid`.

| Commande | Résultat final |
| --- | --- |
| `npm.cmd run lint` | **Code 0 ; 0 erreur, 0 avertissement ESLint** |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` | **Code 0 ; 0 erreur TypeScript** |
| `node node_modules/vitest/vitest.mjs run --maxWorkers=1 --minWorkers=1 --no-file-parallelism` | **Code 0 ; 66 réussites, 0 échec ; 4 fichiers réussis** |
| `npm.cmd run build` | **Code 0 ; compilation, lint/types et génération 16/16 réussis** |
| `npm.cmd ls --all --json` | **Code 0 ; 0 dépendance invalide, 2 entrées optionnelles `extraneous`** |
| `git diff --check` | **Code 0 ; aucun défaut d'espacement** |

Le premier typecheck de la copie temporaire a signalé 122 erreurs parce que
le script de copie omettait `DATA_MODEL.ts`, réexporté par les types du domaine.
La copie a été complétée, sans modifier ce fichier ni le métier ; le contrôle
suivant est entièrement vert. Le premier lint a proposé la cible ES2017 :
elle a été intégrée, puis le lint relancé avec succès avant les autres étapes.
Le build n'a nécessité aucune reprise.
Le typecheck final est silencieux ; son code 0 est constaté dans la sortie
d'exécution. Le journal d'erreurs initial, laissé intact par `Tee-Object` lors
de cette sortie vide, est identifié comme périmé dans
`typecheck-initial-stale.log` ; `typecheck-final-result.txt` consigne le résultat final.

Les avertissements de dépréciation de `next lint` (suppression en Next 16),
de l'API CJS de Vite et de certains outils npm ne sont pas des échecs de test.
Les journaux, archives Lucide, codemod et scripts de contrôle sont conservés
dans le dossier temporaire de mission, hors du dépôt.

## Limites, risques restants et recette manuelle

- Aucun nouvel audit exhaustif de dépendances : aucun `npm audit` ni
  `npm audit fix`. Les résidus **S05** du rapport précédent restent à traiter,
  notamment PostCSS interne à Next **8.4.31**, Vitest **2.1.9** / Vite **5.4.21**,
  Zod **3.25.76** et les familles glob/minimatch concernées.
- L'inventaire npm final marque `@img/sharp-wasm32@0.35.6` et
  `@emnapi/runtime@1.11.3` comme `extraneous`. Ces deux entrées optionnelles
  sont présentes dans le verrou régénéré par npm, dans les dépendances des
  backends WASM optionnels. Le backend natif `@img/sharp-win32-x64` est installé ;
  Sharp conserve aussi un recours au WASM en cas d'échec du chargement natif.
  Elles sont conservées et signalées ; aucun nettoyage du verrou après le build.
- Le build qualifie les sources avec les limites de ressources et les URL
  factices décrites ci-dessus. Il ne valide ni les secrets, ni la configuration
  réelle de l'hébergement, ni le comportement visuel dans un navigateur.
- Recetter les trois fiches détail depuis leurs listes, les liens croisés,
  les identifiants absents et les retours arrière/avant ; vérifier aussi les
  changements de période et les compteurs du dashboard.
- Vérifier le graphique financier, sa légende et ses infobulles avec React 19
  (Recharts reste en 2.15.4), les modales/formulaires, la visite guidée,
  les notifications et le panneau latéral sur mobile et bureau.
- Comparer les six icônes aux vues précédentes, puis la police Inter,
  les photos, le logo et l'aperçu Open Graph. Les tests SVG ne remplacent pas
  cette recette visuelle.

Aucun conflit, merge ou changement de base. Aucune lecture de fichier `.env*`,
clé ou jeton ; aucune modification des workflows, du déploiement ou des données.
Aucun Docker, E2E, runner CI, serveur de recette, déploiement ou release lancé.
Les STOP LinkedIn #775 et Annecy 1778c8cb n'ont pas été touchés.
Aucun push ni appel GitHub écrivant, aucune PR créée. Le script appelant est
responsable de la poussée sans force ; la recette manuelle précède toute
décision ultérieure de mise en production.

## Commits

- `309873c` — `chore(deps): migrer vers Next 15.5.29 et React 19`.
- `4e675c5` — `fix: adapter les paramètres Next et préserver les icônes`.
- Le présent rapport fait l'objet du commit `docs: consigner la migration majeure de Next`.

VERDICT: POUSSER
