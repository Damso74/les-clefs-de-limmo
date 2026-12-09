# Corrections de sécurité — 9 décembre 2026

## Périmètre et décision

Mission Pilotage exécutée sur YogaPro7, branche `codex/securite-20261209`,
depuis `f12c405` (identique à la référence locale `origin/index` au départ).
Source : `C:/Users/credo/Code/_pilotage/revues/2026-12-09-securite-les-clefs-de-limmo.md`.

**Correction partielle de S05 ; S01 reste bloquant.** Les correctifs complets
nécessitent des migrations majeures exclues par le mandat « version corrective
ou mineure compatible ». Aucune migration majeure, aucun override imposant une
version hors des plages existantes, aucune intégration d'une branche DVF.

| Constat | État sur cette branche | Décision |
| --- | --- | --- |
| S01 — Next.js | Applicable, non corrigé | Next reste en 14.2.35 ; demander une autorisation de migration majeure. |
| S02 — CSV DVF non bornés | Absent | Le code DVF Claude n'est pas présent ; aucune modification. |
| S03 — quotas DVF/BAN | Absent | Aucune route d'estimation ou d'adresses sur cette base. |
| S04 — transmission anticipée à BAN | Absent | Aucun champ ni appel BAN sur cette base ; le choix de parcours relève de la branche DVF retenue. |
| S05 — autres dépendances | Partiellement corrigé | Mises à jour compatibles du verrou et test d'intégration CSS ; résidu détaillé ci-dessous. |
| S06 — CSP/en-têtes, faible | Inchangé | Hors des constats critiques/élevés/moyens demandés ; une politique CSP exige une validation du rendu. |
| S07 — débit des alertes, faible | Inchangé | Hors de la priorité demandée ; aucune infrastructure de quota ajoutée. |

La revue fournie n'a identifié aucun secret en clair. Aucun secret n'a été lu,
affiché, remplacé ou tourné pendant cette mission ; aucun fichier `.env*`, jeton
ou clé n'a été ouvert ou modifié. Aucune révocation n'a été exécutée.

## S01 — Limite d'autorisation

L'[avis officiel GHSA-p293-qw3h-jr36](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36)
classe les versions `>=13.4 <15.5.24` comme affectées pour les serveurs utilisant
un système de fichiers Windows et indique l'absence de contournement connu.
Le poste Yoga est Windows ; l'OS du serveur déployé n'est pas établi. Il ne
s'agit donc pas d'une exploitation constatée.

La [politique officielle de support](https://nextjs.org/support-policy) classe
Next 14 hors support. Le plancher 15.5.24 de cet avis ne couvre pas tous les
avis ultérieurs de la revue : celle-ci propose au moins **15.5.29 ou 16.4.5**,
à revalider lors du chantier. Ces deux options sont des migrations majeures
depuis Next 14, avec vérification de React et d'ESLint associée.

Le mandat patch/mineur ne permet pas de réaliser ce correctif. Next et sa
configuration restent inchangés. Aucun contrôle de l'hébergement ni de la
production n'a été réalisé.

## S05 — Mises à jour compatibles

Commit : `1f9dd83 fix(securite): actualiser les dépendances compatibles de S05`.

Seul `package-lock.json` change pour les dépendances. Les déclarations de
`package.json` restent identiques. npm a régénéré le verrou dans les plages
existantes ; les **50 instances actualisées** conservent leur majeure.
Une dépendance binaire optionnelle Rollup Android x64 apparaît et `cssesc`,
devenu inutile au parser actualisé, disparaît.

| Paquet | Avant | Après | État par rapport aux plages de la revue |
| --- | --- | --- | --- |
| ajv | 6.12.6 | 6.15.0 | Hors des plages citées |
| baseline-browser-mapping | 2.9.19 | 2.11.43 | Hors des plages citées |
| brace-expansion | 1.1.12 / 2.0.2 | 1.1.22 / 2.1.8 | Hors des plages citées |
| browserslist | 4.28.1 | 4.29.6 | Hors des plages citées |
| cross-spawn | 7.0.6 | 7.1.2 | Hors des plages citées |
| flatted | 3.3.3 | 3.6.1 | Hors des plages citées |
| js-yaml | 4.1.1 | 4.3.3 | Hors des plages citées |
| lodash | 4.17.23 | 4.18.1 | Hors des plages citées |
| nanoid | 3.3.11 | 3.3.20 | Hors des plages citées |
| picomatch | 2.3.1 / 4.0.3 | 2.3.2 / 4.0.7 | Hors des plages citées |
| postcss-selector-parser | 6.1.2 | 6.1.6 | Hors des plages citées |
| rollup | 4.57.1 | 4.70.1 | Hors des plages citées |
| source-map-js | 1.2.1 | 1.3.0 | Hors des plages citées |
| minimatch | 3.1.2 / 9.0.5 | 3.1.5 / 9.0.9 | Correction partielle : les avis couvrant la ligne 9 restent applicables |
| postcss | 8.5.6 et copie Next 8.4.31 | 8.5.34 et copie Next 8.4.31 | Correction partielle : la copie imposée par Next reste affectée |

Le contrôle des versions compare le verrou aux plages **de la revue fournie** :
13 noms de paquets (16 instances) en sortent entièrement. Ce n'est pas un nouvel
audit exhaustif ni une garantie d'absence d'autres avis. Aucun `npm audit`,
`npm audit fix` ou appel à une API d'audit n'a été effectué pendant cette mission.

Commandes de régénération, puis installation depuis le verrou :

```powershell
npm update --package-lock-only --ignore-scripts --no-audit --no-fund ajv baseline-browser-mapping brace-expansion browserslist cross-spawn flatted js-yaml lodash minimatch nanoid picomatch postcss postcss-selector-parser rollup source-map-js
npm update glob --package-lock-only --ignore-scripts --no-audit --no-fund
npm ci --ignore-scripts --no-audit --no-fund
```

L'actualisation ciblée de glob ne change pas sa résolution :
`@next/eslint-plugin-next` impose exactement `10.3.10`. L'installation réussit
(541 paquets ajoutés), sans exécuter les scripts de cycle de vie.

### Résidu non corrigé

| Paquet ou famille | Version conservée | Contrainte et suite nécessaire |
| --- | --- | --- |
| Next | 14.2.35 | S01 ; migration majeure nécessaire. |
| PostCSS interne à Next | 8.4.31 | Dépendance exacte de Next ; ne pas forcer un override sans validation. |
| Vitest / @vitest/mocker | 2.1.9 | Le plancher complet proposé par la revue est 4.1.12 ; migration majeure. |
| Vite | 5.4.21 | Vitest et vite-node imposent `^5.0.0` ; les correctifs de la revue dépassent cette ligne. |
| esbuild | 0.21.5 | Vite impose `^0.21.3` ; le correctif `>=0.25.0` sort de cette plage compatible. |
| tinypool | 1.1.1 | Vitest impose `^1.0.1` ; la revue exige au moins 2.1.2. |
| Zod | 3.25.76 | La revue exige au moins 4.6.6 ; migration à coordonner avec `@hookform/resolvers` et les schémas. |
| glob | 10.3.10 / 7.2.3 | Les deux copies restent dans des plages de la revue ; ne pas remplacer de force la majeure attendue par les parents. |
| minimatch | 9.0.9 | Les avis couvrant `>=7.0.0 <11.0.1` et `>=7.4.0 <=11.0.7` subsistent ; une autre ligne majeure est nécessaire. |

Les conditions d'exposition décrites dans la revue restent à qualifier. En
particulier, l'[avis Vitest](https://github.com/vitest-dev/vitest/security/advisories/GHSA-5xrq-8626-4rwp)
concerne l'API/UI et le mode navigateur ; la validation ici utilise uniquement
`vitest run`, sans UI/API exposée ni navigateur.

## Tests et contrôles

Nouveau test `src/styles/postcss.test.ts` : exécution en mémoire de PostCSS,
Tailwind et Autoprefixer sur un extrait synthétique ; vérification des utilitaires,
du préfixage Safari et de la source map. Aucun réseau ni fichier de sortie.

Le premier passage donne **21 réussites et 1 échec** : le test préexistant
`getDashboardData > passes config to computeAlerts` dépend de l'horloge réelle.
Au 9 décembre 2026, son ancienne date de vacance dépasse aussi le seuil de
200 jours censé supprimer l'alerte. L'horloge est désormais figée au 15 février
2026 dans ce seul groupe, puis restaurée. Aucun code ni fixture métier ne change.

Le relais npm PowerShell a absorbé les options après `--` lors des premières
tentatives typecheck/tests. Les validations faisant foi ci-dessous appellent
directement les exécutables Node pour garantir les options, dont le worker unique.
Après la correction du test, lint et typecheck ont été relancés en série.

Environnement : Node **22.12.0**, npm **11.3.0**. Chaque validation utilise
`NODE_OPTIONS=--max-old-space-size=1536`. Aucun build, Docker, E2E, runner CI,
déploiement ou commande de release n'a été lancé.

| Commande | Résultat final |
| --- | --- |
| `npm run lint` | Code 0 ; 0 erreur, 0 avertissement ESLint |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` | Code 0 ; 0 erreur TypeScript |
| `node node_modules/vitest/vitest.mjs run --maxWorkers=1 --minWorkers=1 --no-file-parallelism` | Code 0 ; **22 réussites, 0 échec, 3 fichiers réussis** |
| `npm.cmd ls --all --json` | Code 0 ; aucun problème de résolution signalé |
| `git diff --check` | Code 0 ; aucun défaut d'espacement |

L'avertissement de dépréciation de l'API CJS de Vite demeure, ainsi que des
avertissements npm sur des outils dépréciés pendant l'installation. Ils ne sont
pas présentés comme des correctifs de sécurité réalisés.

Revue indépendante en lecture seule : verrou et tests jugés cohérents avec le
périmètre. Aucun conflit Git, merge ou changement de base. Aucune donnée métier,
migration, configuration CI ou de déploiement modifiée. Aucun push ni appel GitHub
écrivant ; aucune PR créée. Les fichiers de contrôle externes sont dans
`C:/Users/credo/Code/_pilotage/tmp/les-clefs-securite-20261209/`.

## Décision demandée à Damien

Autoriser un chantier distinct de migrations majeures pour **Next et son outillage,
Vitest/Vite et Zod avec les dépendances liées**, afin de terminer S01 et S05 ?
Le présent mandat ne permet pas ces changements. Les corrections compatibles sont
commitées pour examen local ; la branche ne doit pas être poussée par le script
appelant tant que ce blocage subsiste.

VERDICT: NE PAS POUSSER
