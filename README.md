# Logiciel de création de patrons cuir

[![CI](https://github.com/Flosilver/leather_pattern_Desktop/actions/workflows/ci.yml/badge.svg)](https://github.com/Flosilver/leather_pattern_Desktop/actions/workflows/ci.yml)

Application de bureau Windows pour concevoir des patrons de maroquinerie. Elle part des dimensions de l'objet fini et des paramètres de fabrication (épaisseur du cuir, type de couture, quincaillerie), puis génère un patron complet : lignes de coupe, de couture et de pli, surcotes, repères et annotations. Le patron est contrôlé, visualisé en 3D (vue pliée) et exporté à l'échelle 1:1.

> **État : socle technique sécurisé (lots 4.1 à 4.3).** L'application Electron s'ouvre, isolée du système, et lit et écrit les fichiers de sa bibliothèque ; le code métier arrive avec le lot 5.1.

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

## Organisation du code

```
packages/
  domain/            modèle de données du patron (noyau métier)
  persistence/       accès aux fichiers et contrat avec la plateforme (noyau métier)
  ui-app/            coque de l'interface (React)
  platform-desktop/  application Electron : processus principal, préchargement, adaptateurs Windows
```

Les autres paquets sont créés quand un lot en a besoin : `geometry`, `rules`, `validation`, `assembly3d`, `io-import`, `io-export` (noyau, TypeScript pur), `ui-editor2d` et `ui-viewer3d` (interface).

Règle d'architecture vérifiée automatiquement par ESLint : **le noyau ne dépend jamais de l'interface, d'Electron ni de Node**.

## Démarrage

Prérequis : Windows 10 ou 11 (64 bits), Node.js 26 LTS (version fixée dans `.node-version`, installée de préférence avec [fnm](https://github.com/Schniz/fnm)), pnpm 12 (`npm install -g pnpm@12`).

```sh
pnpm install    # installer les dépendances
pnpm dev        # lancer l'application, rechargée à chaque modification
pnpm check      # tout vérifier : types, lint, formatage, tests
pnpm test       # lancer les tests unitaires
pnpm build      # compiler l'application
pnpm start      # lancer l'application compilée
pnpm test:e2e   # tests de bout en bout (après pnpm build)
pnpm security   # contrôles de sécurité du dépôt et audit des dépendances
pnpm format     # reformater le code
```

L'application range sa bibliothèque dans `%APPDATA%\Patrons cuir\bibliotheque`. L'installateur Windows arrivera avec le lot 9.1.

## Intégration continue

À chaque push sur `main` ou `develop` et à chaque pull request, GitHub Actions relance `pnpm check`, compile l'application et lance les tests de bout en bout sous Windows. Fonctionnement expliqué pas à pas : [docs/ci.md](docs/ci.md).

## Sécurité

L'interface tourne isolée du système : sans Node, servie par le protocole `app://`, sans réseau, et limitée au dossier de sa bibliothèque. Deux workflows de plus, `securite.yml` (audit des dépendances, réglages, analyse des workflows) et `codeql.yml` (analyse du code), tournent à chaque push et chaque lundi. Dependabot propose les mises à jour. Détails et réglages GitHub à faire : [docs/securite.md](docs/securite.md).

## Licence

À définir avant la sortie de la v1.
