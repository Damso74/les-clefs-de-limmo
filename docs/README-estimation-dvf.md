# Prototype — estimation en 30 secondes

Page isolée **`/estimation`**, hors du layout de gestion. Aucun changement de la page d'accueil, de la navigation ou des données fictives existantes. Aucun déploiement.

## Lancer

```sh
npm ci --no-audit --no-fund
npm run dev
# http://localhost:3000/estimation
```

Aucune clé ni variable d'environnement nécessaire. Seuls des services publics sans authentification sont interrogés. Le formulaire d'appel est facultatif : son bouton affiche **« démonstration, rien n'est envoyé »**, sans requête réseau ni stockage des coordonnées.

## Ce qui marche

- Recherche d'adresse sur soumission, puis **confirmation explicite** parmi cinq propositions BAN ; avertissement si correspondance incertaine.
- Ventes dans un rayon de **500 m**, y compris au-delà des limites communales. Filtrage par rectangle à la source, puis distance Haversine exacte au centre de parcelle DVF.
- Appartements et maisons séparés : effectif, P25, médiane, P75 en €/m² ; médiane et effectif par année **2022–2026**. Une année vide donne `—`, jamais zéro €/m². **2026 est limité au premier semestre**, pas une année complète.
- Quantiles interpolés au rang `(n − 1) × p`. La fourchette représente la moitié centrale des prix observés, pas un intervalle de confiance ni une estimation personnalisée.
- Lecture des **mutations complètes** par identifiant avant calcul. Sélection conservatrice : une seule ligne de logement, une parcelle, une disposition, nature `Vente`, prix/date cohérents, prix et surface bâtie strictement positifs. Dépendances et terrain sur la même parcelle possibles : le prix global, incluant ces éléments, est rapporté à la surface bâtie du logement. Mutations multilocaux, multiparcelles, mixtes/commerciales et valeurs invalides exclues ; effectif des exclusions affiché. Il ne faut pas diviser le prix répété d'une mutation par chaque ligne DVF.

## Sources et dates

Consultées et testées par petites requêtes le **8 décembre 2026** :

- Géocodage demandé : <https://api-adresse.data.gouv.fr/search/?q=10%20rue%20de%20la%20paix%20paris&limit=5&autocomplete=0>.
- Secours officiel IGN : <https://data.geopf.fr/geocodage/search?q=10%20rue%20de%20la%20paix%20paris&limit=5&autocomplete=0>. L'ancienne URL est dépréciée selon <https://adresse.data.gouv.fr/outils/api-doc/adresse>. La BAN est actualisée deux fois par semaine ; aucun instantané local d'adresses n'est figé.
- DVF géolocalisées, DGFiP / data.gouv.fr, Licence Ouverte 2.0 : <https://www.data.gouv.fr/datasets/demandes-de-valeurs-foncieres-geolocalisees> ; métadonnées <https://www.data.gouv.fr/api/1/datasets/demandes-de-valeurs-foncieres-geolocalisees/>. Livraison **20 octobre 2026**, couverture du jeu juillet 2021–juin 2026 ; le prototype utilise janvier 2022–juin 2026.
- API officielle et pagination : <https://www.data.gouv.fr/dataservices/api-tabulaire-data-gouv-fr-beta>.

Ressources annuelles exactes (chaque lien expose une seule ligne pour inspection) :

| Année | URL de l'API |
| --- | --- |
| 2022 | <https://tabular-api.data.gouv.fr/api/resources/8e32f824-9382-40b3-b0f5-3997aa4c4351/data/?page_size=1> |
| 2023 | <https://tabular-api.data.gouv.fr/api/resources/c7cc1608-2e27-4754-8f59-54391ef363c6/data/?page_size=1> |
| 2024 | <https://tabular-api.data.gouv.fr/api/resources/e7421d40-c719-459c-a942-38d3a0a23fdf/data/?page_size=1> |
| 2025 | <https://tabular-api.data.gouv.fr/api/resources/b3a0c6d2-2a5a-45a3-81a8-9e860caf5e14/data/?page_size=1> |
| 2026 S1 | <https://tabular-api.data.gouv.fr/api/resources/4fa87df4-ac08-447f-8460-2daed16c2cfb/data/?page_size=1> |

Filtres : `latitude__greater`, `latitude__less`, `longitude__greater`, `longitude__less`, puis `id_mutation__in` par groupes de 40. Pages de 200 lignes maximum. Les réponses publiques restent en mémoire, sans cache disque ; les éventuels téléchargements bruts manuels doivent aller dans **`data/estimation-raw/`**, ignoré par Git.

## Limites et vérifications

Budget de la recherche DVF : 25 s ; 8 s par appel public ; traitement séquentiel des années pour limiter la mémoire. Limites : 2 Mio par page, 2 000 lignes par requête filtrée, 400 mutations candidates par année. En cas de dépassement, d'année indisponible ou de pagination incomplète, une erreur explicite remplace le résultat entier. Les données ne sont jamais présentées comme exhaustives après une troncature. Le titre « 30 secondes » exprime un objectif, sans garantie de disponibilité des API.

Les prix sont des repères descriptifs bruts, sans correction de l'état du bien, des dépendances ou de l'évolution de la composition des ventes. La sélection conservatrice peut exclure beaucoup de transactions. Les quantiles de petits effectifs restent fragiles. DVF ne couvre pas l'Alsace, la Moselle et Mayotte ; zéro vente exploitable peut aussi correspondre à une zone non couverte. La géolocalisation au centre de parcelle est approximative.

Vérifications légères : `npm run lint`, `npm run typecheck`, `npm test -- --maxWorkers=1 --minWorkers=1 --pool=forks` (sous PowerShell, utiliser **`npm.cmd test -- --maxWorkers=1 --minWorkers=1 --pool=forks`** pour transmettre correctement les options). Un seul processus de test ; `NODE_OPTIONS=--max-old-space-size=768` peut borner son tas. Les tests unitaires couvrent calcul, normalisation et erreurs des API avec réponses simulées. Les résultats exacts et le contrôle réseau réel sont consignés ci-dessous à la livraison.

Non vérifiés : rendu dans un navigateur, E2E, build de production, exhaustivité nationale et performance sous charge. Aucun Docker, CI, déploiement, mail ou formulaire sortant. La page est `noindex`. Ce prototype local n'intègre pas les protections d'exploitation d'un service public ouvert.

### Résultats de livraison — 08/12/2026

- `npm ci --no-audit --no-fund` : succès, 541 paquets installés, lock inchangé. Avertissements de dépendances dépréciées de la pile existante ; aucun audit de sécurité exécuté.
- `npm run lint` : code 0, aucune erreur ni avertissement ESLint.
- `npm run typecheck` : code 0, aucune erreur TypeScript. Le module reste compatible avec la cible TypeScript existante sans modifier sa configuration.
- `npm.cmd test -- --maxWorkers=1 --minWorkers=1 --pool=forks` : **62 réussites, 1 échec / 63 tests**, 4 fichiers réussis / 5. Les **42 tests ajoutés au prototype réussissent** (calculs 17, DVF 19, géocodage 6). Avertissement de dépréciation de l'API CJS de Vite.
- Écart **préexistant**, reproduit isolément avec `npm.cmd test -- src/domain/services/dashboard.service.test.ts --maxWorkers=1 --minWorkers=1 --pool=forks` : **7 réussites, 1 échec / 8**. `getDashboardData > passes config to computeAlerts`, ligne 200 : attendu `0`, reçu `1`. Le test utilise une vacance au `2025-11-01`, un seuil de 200 jours et la date réelle via `today()`, sans horloge figée. Au 08/12/2026, cette durée dépasse le seuil. Les fichiers `src/domain`, `src/lib`, `vitest.config.ts` et `package-lock.json` sont identiques à la base `a14de5c` (`git diff --exit-code HEAD -- …` à cette étape). Aucune correction du tableau de bord dans ce prototype.
- Contrôle réseau réel **des modules du prototype**, exécutés avec Node et transpilation TypeScript en mémoire, sans serveur Next ni navigateur : géocodage BAN réussi ; recherche DVF en **9 567 ms** au point `45.86, 6.33` (Les Clefs), rayon 500 m, cinq millésimes. **6 ventes d'appartements retenues**, **0 maison**, **7 mutations exclues** ; P25 `3 684,47`, médiane `4 499,89`, P75 `4 665,48` €/m². Ces valeurs sont un témoin technique daté et ne constituent pas une estimation d'un bien précis. Aucun fichier brut créé. Les deux endpoints publics de géocodage et les cinq ressources annuelles ont aussi répondu aux petites requêtes de qualification.

À faire ultérieurement : figer l'horloge du test historique hors de ce périmètre ; vérifier visuellement la page et la disponibilité des sources avant toute éventuelle publication, qui reste hors mission.
