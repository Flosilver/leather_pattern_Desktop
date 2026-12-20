# Logiciel de création de patrons cuir

Application de bureau Windows pour concevoir des patrons de maroquinerie. Elle part des dimensions de l'objet fini et des paramètres de fabrication (épaisseur du cuir, type de couture, quincaillerie), puis génère un patron complet : lignes de coupe, de couture et de pli, surcotes, repères et annotations. Le patron est contrôlé, visualisé en 3D (vue pliée) et exporté à l'échelle 1:1.

> **État : cadrage terminé, développement pas encore commencé.** Les commandes ci-dessous seront disponibles à la fin du lot 4.1 (monorepo et intégration continue).

## Fonctions de la v1

- Modèle préréglé de **pochette à rabat** et création libre de pièces
- Marges, surcotes de pli, enroulements et soufflets calculés selon des règles métier paramétrables
- Contrôle de conformité et statut du patron (brouillon, prototype, validé)
- Prototype papier, retour de prototype et historique de versions
- Export PDF 1:1 (tuiles A4/A3, carré de calibrage), SVG et DXF de découpe
- Import SVG et DXF
- Vue 3D pliée, en lecture seule, synchronisée avec l'éditeur 2D
- Bibliothèque personnelle de patrons, 100 % hors ligne

## Pile technique

TypeScript strict · Electron (electron-vite, electron-builder) · React · three.js · Zod · monorepo pnpm · ESLint, Prettier · Vitest, fast-check, Playwright · GitHub Actions sous Windows.

Le noyau métier (`domain`, `geometry`, `rules`, `validation`, `assembly3d`, `io-*`, `persistence`) est du TypeScript pur, sans dépendance à l'interface ni à Electron.

## Démarrage (à venir)

Prérequis : Windows 10 ou 11 (64 bits), Node.js LTS, pnpm.

```sh
pnpm install   # installer les dépendances
pnpm dev       # lancer l'application en développement
pnpm test      # lancer les tests
pnpm build     # produire l'installateur Windows
```

## Documentation

Exigences fonctionnelles et techniques, registre des décisions, ADR et WBS : dossier `docs/` (à importer depuis les documents de cadrage du projet).

## Licence

À définir avant la sortie de la v1.
