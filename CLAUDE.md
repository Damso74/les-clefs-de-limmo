# Contexte Claude Code — Les Clefs de l'Immo (`Damso74/les-clefs-de-limmo`)

Pas d'`AGENTS.md` dans ce dépôt : ce fichier porte le contexte de session et les garde-fous de Damien. Le produit est décrit dans `README.md`, `PRD.md`, `ARCHITECTURE.md` et `DATA_MODEL.ts`.

## Le projet

- Application de démonstration pour le pilotage d'un parc immobilier communal (biens, lots, candidatures, baux, paiements, travaux, contrats, documents). **Mode démo : toutes les données sont fictives.**
- Next.js 14 (App Router), React 18, TypeScript strict, Tailwind CSS 3, TanStack Table, React Hook Form + Zod, Recharts ; tests Vitest.
- npm (`package-lock.json`), branche par défaut **`index`** (pas `main`), déploiement Vercel (`vercel.json`).

## Repères dans le code

- Pages : `src/app/` (groupe `(app)` pour l'application, `api/` pour les routes).
- Métier : `src/domain/` (`types`, `services`, `repositories`) ; composants dans `src/components/`.
- Modèle de données de référence : `DATA_MODEL.ts` ; script du logo : `scripts/copy-logo.js`.

## Commandes utiles

- Installation : `npm ci`
- Développement : `npm run dev`
- Lint : `npm run lint`
- Tests : `npm test` (Vitest, une passe) ; `npm run test:watch` en continu
- Build : `npm run build`

Pas de workflow GitHub Actions dans ce dépôt : la vérification est locale (lint, tests, build). Le dire dans le compte rendu.

## Règles de Damien

- Répondre en français, comptes rendus courts et factuels ; toujours dire ce qui n'est pas vérifié.
- Travailler sur une branche dédiée et ouvrir une PR **brouillon** vers `index`.
- GO de Damien **par formulaire** avant : fusion, mise en production, release, suppression distante (branche, PR, données), manipulation de secret, tout envoi externe (e-mail, message, publication).
- Jamais de force-push.
- Ne jamais lire `.env*`, clés ou jetons ; aucun secret dans les commits, logs ou rapports.
- CI : GitHub Actions hébergé est bloqué par la facturation. Toute CI lourde passe par les runners locaux du PC via la garde `gate.py` (`C:\Users\credo\Documents\ChatGPT\Boite Mail\pc-resource-control\gate.py`, vérifier `status` d'abord). Au plus 2 CI lourdes en parallèle (lanceur local) et un seul opérateur à l'écran. Si un workflow hébergé apparaît et se déclenche, annuler le run (`gh run cancel`).
- Tour de contrôle : `C:\Users\credo\Code\agents\pilotage` (`README.md`, `SUIVI-DECISIONS.md`, `PERIMETRES.md`). Les décisions, STOP et périmètres y sont tenus ; un STOP ne se lève jamais soi-même.

## Garde-fous propres aux Clefs de l'Immo

- **Projet client** (dossier `clients/`). Une fusion sur `index` peut déclencher un déploiement Vercel de production : GO nominatif de Damien, après vérification du déploiement attendu.
- Données **fictives uniquement** : aucun nom réel de locataire, candidat, agent ou élu, aucune adresse personnelle ni donnée bancaire dans le code, les fixtures, les captures ou les rapports.
- Estimation (page `/estimation`, données DVF, PR #1 en cours) : sources publiques citées et datées ; une estimation est présentée comme indicative, jamais comme une valeur certaine.
- Les visuels à la racine (photos des biens) et le logo : ne pas les remplacer, les supprimer ni les publier ailleurs sans GO.
- Aucun service payant, compte ou clé d'API ajouté sans GO.
