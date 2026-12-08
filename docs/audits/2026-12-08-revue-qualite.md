# Revue qualité — 8 décembre 2026

## Périmètre et état initial

Exécution locale sur **YOGAPRO7**, dans `C:\Users\credo\Code\les-clefs-de-limmo`, branche `codex/qualite-20261208`. Arbre propre au départ ; `HEAD` et la référence locale `origin/index` désignaient tous deux `f12c4050457d0103e236f811bfef44b1d376680c`. Aucune actualisation distante ni intégration de branche nécessaire ; aucune autre branche modifiée.

Installation : `npm ci --no-audit --no-fund`, code 0, **541 paquets ajoutés**. `package.json` et `package-lock.json` inchangés. Versions constatées : Node 22.12.0, npm 11.3.0 ; lockfile : Next 14.2.35, React 18.3.1, TypeScript 5.9.3, Vitest 2.1.9, ESLint 8.57.1, Zod 3.25.76.

Structure : Next App Router (`src/app`), composants, domaine séparé en types/services/repositories, schémas Zod et utilitaires. **105 fichiers TypeScript/TSX hors tests**. Les données et repositories sont ceux de la démonstration existante.

Scripts présents : `dev`, `build`, `start`, `lint`, `test`, `test:watch`. Aucun script `typecheck` ; vérification directe avec le TypeScript installé. Aucun workflow GitHub Actions suivi dans ce dépôt : les vérifications de cette mission sont locales. Le README mentionne pnpm alors que le lockfile et `CLAUDE.md` indiquent npm : dette documentaire mineure.

## Mesures avant / après

| Vérification | Avant, base `f12c405` | Après |
| --- | --- | --- |
| `npm run lint` | Code 0 ; 0 erreur, 0 avertissement ESLint | Code 0 ; 0 erreur, 0 avertissement ESLint |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` | Code 0 ; 0 diagnostic | Code 0 ; 0 diagnostic |
| `node node_modules/vitest/vitest.mjs run --maxWorkers=1 --minWorkers=1` | Code 1 ; **20 réussites, 1 échec, 0 skip** ; 1 fichier vert / 1 rouge ; 8,23 s | Code 0 ; **165 réussites, 0 échec, 4 skips** ; 11 fichiers verts ; 25,91 s |
| Fichiers de tests | 2 | 11 (+9) |
| Cas de tests, skips inclus | 21 | 169 (+148) |
| Utilitaires avec tests directs : `dates`, `money`, `format`, `id`, `cn` | 1 / 5 | 5 / 5 |
| Schémas d'entités avec tests directs | 0 / 9 | 5 / 9 |
| Modules de production directement ciblés par les tests | 2 | 11 |

Le lancement initial `npm test -- --maxWorkers=1 --minWorkers=1` a aussi donné **20 réussites / 1 échec**, mais npm a interprété les deux options comme des options npm et ne les a pas transmises à Vitest. La mesure de référence a donc été refaite avec le binaire local, un seul worker. Toutes les passes suivantes ont utilisé ce binaire. Les contrôles lint, TypeScript et tests ont été exécutés successivement.

**L'échec existait sur la base de départ** : `dashboard.service.test.ts`, cas `getDashboardData > passes config to computeAlerts`. Sans gel d'horloge, la vacance commencée le 1er novembre 2025 dépasse désormais 200 jours. Le test exige pourtant zéro alerte avec cette limite. Correction exclusivement dans le test : horloge figée au 15 février 2026 et rétablie après chaque cas. Vérification ciblée : `node node_modules/vitest/vitest.mjs run src/domain/services/dashboard.service.test.ts --maxWorkers=1 --minWorkers=1`, **8 réussites, 0 échec**, code 0.

Ces nombres décrivent les tests et les modules ciblés, **pas une couverture de lignes ou de branches**. Aucun pourcentage instrumenté n'est disponible : le fournisseur `@vitest/coverage-v8` n'est pas présent au lockfile ; aucune dépendance ajoutée pour cette revue.

## Constats priorisés

### P1 — Défauts fonctionnels reproduits

- **Q-01 — Historique mensuel incorrect en fin de mois.** `src/lib/utils/dates.ts:93-101` conserve le jour courant pendant `setMonth`. Horloge figée au **31 mars 2026**, `getLastMonths(3)` renvoie `["2026-02", "2026-03", "2026-03"]` au lieu de janvier/février/mars. Le graphique du dashboard (`dashboard.service.ts:277`) et le sélecteur (`PeriodSelector.tsx:26`) utilisent cette fonction. Test de régression **skip** dans `dates.test.ts`.
- **Q-03 — Méthode de paiement facultative incompatible avec l'option vide du formulaire.** `PaymentForm.tsx:125-128` envoie `method: ""`, mais `payment.schema.ts:10` accepte uniquement une méthode connue ou `undefined`. Le schéma rejette ce payload ; le formulaire n'affiche pas `errors.method`. Le rejet est reproduit au niveau schéma, le blocage visuel reste une déduction du code, sans test navigateur. Test de régression **skip** dans `payment.schema.test.ts` ; correction future à placer à la frontière formulaire/validation.

### P2 — Validation, cohérence et typage

- **Q-02 — Mois invalides acceptés.** `payment.schema.ts:5` contrôle seulement la forme numérique. `safeParse` accepte **`2026-00` et `2026-13`** sur un paiement fictif valide par ailleurs. Test de régression **skip** dans `payment.schema.test.ts`, couvrant les deux valeurs. `parseYearMonth` rejette déjà ces valeurs, d'où une incohérence entre utilitaire et schéma.
- **Q-04 — URL des métadonnées mal calculée.** `src/app/layout.tsx:7-14` est interprété comme `(NEXT_PUBLIC_APP_URL ?? VERCEL_URL) ? https://${VERCEL_URL} : localhost`. Avec uniquement une URL publique factice, le résultat est **`https://undefined`** ; avec les deux valeurs, l'URL publique est ignorée. Expression reproduite avec des arguments fictifs uniquement. Configuration réelle non consultée ; impact réel dépendant de cette configuration.
- **Q-06 — Expiration d'un document incohérente entre table et alertes.** `documentColumns.tsx:69` compare la date d'expiration à l'heure courante ; `dashboard.service.ts:228` exige une date strictement antérieure à aujourd'hui. Le jour d'échéance, à midi UTC, la table peut afficher « Expiré » sans alerte correspondante. Constat statique ; convention métier à préciser avant correction.
- **Q-07 — Une panne de notifications ressemble à un résultat vide.** `Topbar.tsx:18-21` ne vérifie pas `res.ok` et transforme une erreur en `[]`, affiché comme « Aucune alerte » (`Topbar.tsx:90-92`). Constat statique, sans appel réseau.
- **Dates et typage :** TypeScript strict passe, mais ne valide pas les valeurs temporelles. `payment.schema.ts:6` accepte une échéance non vide sans vérifier une date ISO ; `lease.schema.ts:6-7` n'impose pas de chronologie. Les comparaisons lexicales du service supposent des dates normalisées. Validation de format à renforcer ; règles de chronologie à confirmer avec le produit.

### P3 — Dette et sécurité de la démonstration

- **Q-05 — Troncature trop longue pour une petite limite.** `src/lib/utils/format.ts:4-6` : `truncate("Texte", 2)` donne **`"Text..."`, longueur 7**. Test de régression **skip** dans `format.test.ts`. Aucun appel applicatif trouvé pour cette fonction ; impact immédiat limité.
- **Frontière de sécurité à préparer avant toute donnée réelle.** La route `src/app/api/alerts/route.ts:13-32` et les layouts examinés ne contrôlent ni session ni autorisation ; aucun middleware d'authentification repéré sous `src`. L'application est explicitement une démonstration à données fictives : dette pour une future exploitation réelle, aucune fuite de données réelles démontrée.
- **Dépendances :** l'installation signale notamment ESLint, glob, rimraf, inflight et les anciens paquets humanwhocodes comme dépréciés. Aucun audit de vulnérabilités exécuté ; aucune conclusion sur l'absence de CVE.

Les quatre défauts couverts par des skips ont été reproduits sur les modules TypeScript existants, transpilés en mémoire avec l'outil installé, sans fichier temporaire ni modification de production. Les régressions attendues restent visibles et commentées ; les skips ne constituent pas des corrections.

## Tests ajoutés et limites

**Dix modules renforcés** : `dates`, `money`, `format`, `id`, `src/lib/utils.ts` (`cn`) et les schémas `payment`, `lease`, `tenant`, `application`, `unit`. Cas normaux et limites : arrondis monétaires, ratios nuls, conflits de classes Tailwind, séries d'identifiants, dates figées, champs requis/facultatifs, nombres invalides, bornes, enums et mises à jour partielles. Les fixtures ajoutées sont entièrement fictives ; aucun accès réseau ni aléa. Le service dashboard existant est seulement stabilisé par son horloge de test.

Restent sans tests directs les quatre autres schémas (`property`, `maintenance`, `contract`, `document`), les repositories, les composants/formulaires et la route HTTP. Les scénarios navigateur et l'intégration complète ne sont pas vérifiés.

Aucun changement du code de production, des données, des migrations, des `.env*`, de la CI ou du déploiement. Aucun Docker, E2E, build, runner CI ou commande de publication exécuté. Aucun secret consulté. Aucun worktree ni dossier temporaire créé. Aucun push ni opération de PR. Les corrections fonctionnelles identifiées restent à traiter dans une mission distincte ; la livraison présente porte sur les tests et le constat qualité.
