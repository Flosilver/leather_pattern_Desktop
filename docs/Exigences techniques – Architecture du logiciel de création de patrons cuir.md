# Exigences techniques – Architecture du logiciel de création de patrons cuir

Document de spécification technique, version 0.3 du 20/12/2026 (décisions D1 à D18 du registre `decisions/Registre des décisions – v1.md` et ADR-001 à 008 de `decisions/ADR – Pile technique (lot 3.4).md` intégrés). Il complète le document « Exigences fonctionnelles – Logiciel de création de patrons cuir » (version 0.3), dont il reprend les références EF, ENF et RM. La pile et l'outillage sont décidés (ADR-001 à 008) ; la géométrie, la 3D, l'export PDF et le rendu 2D restent à choisir par les prototypes et les maquettes.

## 1. Objet et hypothèses

Ce document fixe les exigences techniques qui encadrent la conception de l'architecture : découpage en modules, règles de dépendance, outils, formats de données, performance, qualité et distribution.

Hypothèses de départ :

- Langage : TypeScript en mode strict (décision prise).
- Plateforme principale : Windows 10 et 11, 64 bits. macOS et Linux sont envisagés bien plus tard et sont hors de la v1.
- Application de bureau Electron pour la v1, sans version web (décidé, D1). L'architecture ne ferme pas la porte à une version web ultérieure : le noyau reste compatible navigateur (AP-01, ET-002).
- Fonctionnement entièrement hors ligne (décidé, D2).
- Bibliothèque de patrons propre à chaque utilisateur, stockée localement.
- Les formats d'import et d'export et les machines de découpe visés sont à préciser plus tard ; l'architecture ne doit dépendre d'aucun d'eux.

Priorités : **M** = indispensable (Must), **S** = important (Should), **C** = souhaitable (Could).

## 2. Principes d'architecture

| Réf. | Principe |
| --- | --- |
| AP-01 | **Noyau indépendant de l'interface** : toute la logique métier (modèle, règles, géométrie, validation, assemblage 3D) vit dans des paquets TypeScript purs, sans dépendance au navigateur, à Electron ni à Node. |
| AP-02 | **Modèle paramétrique comme source de vérité** : l'utilisateur modifie des paramètres (dimensions, épaisseurs, types de couture, quincaillerie) ; pièces, marges, surcotes, repères et vue 3D en sont dérivés. |
| AP-03 | **Calculs déterministes et purs** : même modèle, même résultat, sans état caché. Cela facilite les tests, le versionnage et le recalcul. |
| AP-04 | **Règles métier en données** : les règles RM-01 à RM-13 sont des données paramétrables, pas du code en dur. |
| AP-05 | **Dépendances à sens unique** : l'interface dépend du noyau, jamais l'inverse. Les fichiers, l'impression et les dialogues passent par des adaptateurs de plateforme. |
| AP-06 | **Formats ouverts et enfichables** : chaque format d'import ou d'export est un module indépendant. |
| AP-07 | **Calculs lourds hors du fil principal** : géométrie, import et génération 3D s'exécutent dans des Web Workers pour garder l'interface fluide. |
| AP-08 | **Précision avant tout** : unité interne en millimètres, aucun arrondi avant l'affichage ou l'export (ENF-01). |

## 3. Vue d'ensemble des modules

Découpage en paquets d'un monorepo TypeScript. Chaque paquet n'est créé que lorsqu'un lot du WBS en a besoin (décision du 20/12/2026, ADR-004) : le monorepo démarre avec `domain` seul, et la v1 compte 12 paquets, `placement` n'étant pas créé en v1.

| Paquet | Responsabilité | Exigences couvertes |
| --- | --- | --- |
| domain | Modèle de données : projet, objet, pièce, pli, couture, repère, matériau, quincaillerie, annotations, versions | EF-001 à 005, 010 à 014, 043, 044 |
| geometry | Primitives (segment, arc, Bézier), décalage de contour, mesures, discrétisation | EF-020 à 026 |
| rules | Données des règles RM et moteur de compensation (marges, surcotes, enroulements, soufflets) | EF-011, 012, 030 à 035, RM-01 à 13 |
| validation | Contrôles de conformité et rapport | EF-050 à 055, 137 |
| assembly3d | Description d'assemblage et maillage 3D indépendant du moteur de rendu | EF-110 à 117 |
| placement | Représentation de la peau, zones, sens du fil, placement des pièces. Après la v1 (exigences S uniquement) | EF-070 à 072 |
| io-import | Import vectoriel et numérisé, conversion en pièces | EF-130 à 138 |
| io-export | PDF 1:1 et tuiles, fichiers de découpe, fiche technique | EF-060, 080 à 089 |
| persistence | Format de projet, versions, bibliothèque, migrations | EF-063, 090 à 095 |
| ui-editor2d | Éditeur 2D des pièces | EF-020 à 027, 040 à 044 |
| ui-viewer3d | Vue 3D interactive | EF-111, 112, 117, 118 |
| ui-app | Coque de l'application, panneaux, parcours guidé, aide | EF-100 à 102 |
| platform-desktop | Adaptateur Windows et Electron (fichiers, impression, mises à jour) | ENF-08, ENF-10 |

## 4. Choix technologiques proposés

Les lignes marquées « décidé » sont tranchées (registre des décisions) ; les autres restent des propositions. L'état de maintenance des bibliothèques tierces est à contrôler avant adoption.

| Domaine | Choix proposé | Alternatives |
| --- | --- | --- |
| Langage | TypeScript strict | (décidé) |
| Monorepo | pnpm workspaces sans orchestrateur, références de projet TypeScript ; paquets créés à la demande (décidé, ADR-004) | Écartés : npm workspaces, pnpm + Turborepo (ajout possible si les builds ralentissent), Nx |
| Build, développement et packaging | electron-vite (processus principal, préchargement, interface) et electron-builder (installateur NSIS par utilisateur, electron-updater) (décidé, ADR-005) | Écartés : Electron Forge, vite-plugin-electron + electron-builder |
| Interface | React (décidé, D3) | Écartés : Svelte 5, Vue 3, SolidJS |
| Rendu 2D | Canvas 2D ou SVG, couche fine maison sur le modèle | Paper.js, Konva |
| Géométrie | À départager par le prototype 3.1 (D15) : Clipper2 en WASM (clipper2-wasm), Clipper2 porté en TypeScript (clipper2-ts), Paper.js + paperjs-offset ; bezier-js pour les courbes | Décalage maison sur arcs (dernier recours) |
| 3D | three.js (react-three-fiber pour l'intégration React) | Babylon.js |
| Import vectoriel | dxf-parser, analyse SVG native, pdf.js pour les PDF | – |
| Import numérisé | OpenCV.js (WASM), seulement si EF-131 est retenu | – |
| Export PDF | pdf-lib ou PDFKit | – |
| Validation de schémas | Zod 4, avec export JSON Schema pour documenter le format de projet (décidé, ADR-006) | Écartés : Valibot, ArkType, TypeBox |
| Persistance locale | Fichiers projet (archive JSON) et index JSON reconstructible de la bibliothèque (décidé, D4) | Écartés : index SQLite (module natif à recompiler pour chaque version d'Electron ; évolution possible si la bibliothèque grossit), tout SQLite, IndexedDB |
| Application de bureau | Electron et electron-builder (décidé, D1) | Écartés : Tauri 2 (chaîne Rust, WebView2), web seul (PWA), Electron + web |
| Lint et formatage | ESLint + typescript-eslint + Prettier, frontières de paquets par eslint-plugin-boundaries (décidé, ADR-007) | Écartés : dependency-cruiser (ajout possible pour les cycles), Biome |
| Tests | Vitest (unitaires, Node et navigateur), fast-check (propriétés), Playwright (application Electron, export) (décidé, ADR-008) | Écartés : Jest, node:test |
| Intégration continue | GitHub Actions sous Windows | – |

## 5. Exigences techniques

### 5.1 Architecture et modularité

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-001 | Organiser le code en monorepo TypeScript strict, avec les paquets de la section 3, chacun créé lorsqu'un lot en a besoin. | M |
| ET-002 | Garder le noyau sans dépendance au navigateur, à Electron ni à Node : il doit se compiler et se tester aussi bien dans Node que dans un navigateur. | M |
| ET-003 | Faire respecter automatiquement la règle de dépendance (interface vers noyau, jamais l'inverse ; noyau sans `ui-*`, `platform-*`, Electron ni modules Node) par eslint-plugin-boundaries, dans l'éditeur et en intégration continue (ADR-007). | M |
| ET-004 | Exposer pour chaque paquet une API publique typée et documentée ; interdire l'accès aux fichiers internes d'un autre paquet. | S |
| ET-005 | Accéder au système (fichiers, impression, dialogues) uniquement par des interfaces d'adaptateur ; v1 implémentée pour Windows et Electron. | M |

### 5.2 Modèle de données

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-010 | Représenter le projet par un modèle paramétrique immuable avec identifiants stables ; la géométrie dérivée n'est jamais source de vérité (EF-027, EF-112). | M |
| ET-011 | Porter dans chaque pièce : forme nette, type de couture par bord, lignes de pli, repères et annotations obligatoires (EF-043). | M |
| ET-012 | Appliquer toute modification par une commande horodatée (ENF-03). | M |
| ET-013 | Permettre d'annuler et de rétablir les commandes. | S |
| ET-014 | Décrire le modèle par un schéma validé à l'exécution à chaque chargement. | M |

### 5.3 Géométrie et précision

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-020 | Utiliser le millimètre comme unité interne et des nombres en double précision ; n'arrondir qu'à l'affichage et à l'export (ENF-01). | M |
| ET-021 | Conserver les courbes (arcs, Bézier) de façon exacte dans le modèle ; ne les discrétiser que pour le décalage, le rendu et l'export, avec une flèche maximale configurable : 0,05 mm par défaut (D16). | M |
| ET-022 | Calculer le décalage de contour (marge de couture) de façon robuste : angles vifs, coins arrondis, courbes concaves et convexes, sans auto-intersection (EF-021, EF-022). | M |
| ET-023 | Fournir des mesures exactes : longueurs de bords, distances, angles, contrôle des 90° (EF-024, EF-042, EF-054). | M |
| ET-024 | Utiliser une tolérance géométrique unique et configurable pour les comparaisons (égalité de longueurs, fermeture de contour) : 0,1 mm par défaut (D16). Des valeurs plus fines (0,01 mm et flèche 0,02 mm) seront réévaluées si les premiers patrons réalisés le justifient. | M |

### 5.4 Moteur de règles et validation

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-030 | Stocker RM-01 à RM-13 dans une configuration versionnée et validée par schéma, avec valeur par défaut, plage et unité. | M |
| ET-031 | Permettre à l'utilisateur de surcharger les règles et de revenir aux valeurs par défaut (ENF-04, EF-012). | M |
| ET-032 | Calculer les surcotes de pli par la formule π × épaisseur ÷ 2, avec un arrondi paramétrable : au 0,5 mm le plus proche par défaut, ou aucun, ou 0,1 mm (EF-030, D9). La valeur exacte est conservée dans la trace de calcul (ET-035). | M |
| ET-033 | Écrire chaque contrôle de conformité comme une fonction pure qui renvoie une liste de constats (règle, gravité, pièce, localisation, message), dans un registre extensible. | M |
| ET-034 | Distinguer conforme, avertissement et bloquant dans le rapport, et s'en servir pour piloter le statut « validé » (EF-050, EF-055). | M |
| ET-035 | Conserver la trace de chaque compensation appliquée (formule, entrées, résultat) pour l'afficher à l'utilisateur (EF-035). | S |

### 5.5 Assemblage et vue 3D

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-040 | Faire générer par le noyau une description d'assemblage (pièces, plis, coutures, repères appariés), puis un maillage 3D indépendant de three.js (EF-110). | M |
| ET-041 | Limiter three.js à l'affichage, aux contrôles de caméra et à l'interaction : aucune règle métier dans le paquet de rendu. | M |
| ET-042 | Décision de la v1 (D5) : pliage géométrique (rotation autour des lignes de pli avec rayon et épaisseur), sans simulation physique du cuir. La v1 produit une vue pliée interactive ; épaisseur, coutures et alertes en 3D viennent en v1.1 (D6). | M |
| ET-043 | Générer le modèle 3D dans un worker et mettre la vue à jour en moins de 2 secondes après une modification (ENF-09), en gardant l'ancienne vue affichée pendant le calcul. | M |
| ET-044 | Alimenter les alertes 3D (plis sous le rayon minimal, longueurs discordantes) avec les constats du module de validation, sans les recalculer dans la vue (EF-114, EF-116). Reporté en v1.1 (D6). | W |
| ET-045 | Permettre la mesure de dimensions sur le modèle 3D à partir de la même géométrie que le noyau (EF-117). Reporté en v1.1 (D6). | W |
| ET-046 | Garder la vue 3D en lecture seule et synchroniser la sélection avec l'éditeur 2D par les identifiants stables du modèle (ET-010) : la vue 3D publie et reçoit des identifiants de pièce et de bord, jamais de géométrie modifiée (EF-123, D7). | M |

### 5.6 Import et export

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-050 | Structurer import et export en modules enfichables, un par format, qui déclarent leurs capacités et leurs options (AP-06). | M |
| ET-051 | Exécuter l'import dans un worker et lire le fichier source en lecture seule, sans jamais le modifier (EF-138). | M |
| ET-052 | Traiter les fichiers importés comme non fiables : validation, limites de taille et de complexité, messages d'erreur lisibles. | M |
| ET-053 | Suivre le pipeline d'import : lecture, tracés normalisés, affectation manuelle des types de ligne, pièces éditables, contrôle de conformité (EF-133, EF-135, EF-137). | M |
| ET-054 | Convertir exactement les millimètres en points PDF et vérifier l'échelle 1:1 par un test automatisé et par le carré de calibrage (EF-080, ENF-02). | M |
| ET-055 | Découper en tuiles A4 et A3 avec repères de raccord et recouvrement paramétrable (EF-081). | M |
| ET-056 | Séparer dans le fichier de découpe les opérations par calque ou par couleur (EF-086). | M |
| ET-057 | Appliquer la compensation du trait de découpe à l'export seulement, jamais dans le modèle (EF-087). | S |
| ET-058 | Ne dépendre d'aucun format ni d'aucune machine de découpe dans le noyau ; ces choix sont repoussés. | M |

### 5.7 Persistance, versions et bibliothèque

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-060 | Définir un format de projet documenté et versionné (champ de version de schéma), avec migrations automatiques vers les versions récentes. | M |
| ET-061 | Stocker le projet dans une archive contenant le modèle en JSON et ses ressources, lisible sans le logiciel. | S |
| ET-062 | Enregistrer les versions comme instantanés immuables, avec la liste des corrections et leur justification (EF-061 à EF-063). | M |
| ET-063 | Stocker la bibliothèque dans le profil Windows de chaque utilisateur, sous forme de fichiers projet, avec un index JSON consultable par nom, objet et version ; l'index se reconstruit en relisant le dossier s'il manque ou s'il est corrompu (EF-090, D4). | M |
| ET-064 | Créer un projet depuis la bibliothèque par copie profonde avec un nouvel identifiant et une référence vers le patron d'origine, sans jamais modifier l'original (EF-094, EF-095). | M |
| ET-065 | Sauvegarder automatiquement et récupérer le travail après un arrêt brutal (ENF-08). | M |
| ET-066 | Écrire les fichiers de façon atomique (fichier temporaire puis remplacement) pour éviter toute corruption. | M |

### 5.8 Performance

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-070 | Recalculer le patron complet en moins d'une seconde après une modification de dimension, sur des pièces typiques (ENF-07). | M |
| ET-071 | Ne jamais bloquer l'interface plus de 100 ms ; déporter les calculs lourds en workers. | S |
| ET-072 | Automatiser des mesures de performance sur des projets types et les exécuter en intégration continue. | S |

### 5.9 Plateforme et distribution

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-080 | Fonctionner sous Windows 10 et 11 en 64 bits, avec un installateur qui ne demande pas de droits administrateur. | M |
| ET-081 | Fonctionner entièrement hors ligne (ENF-08, D2) ; toute fonction réseau future (vérification des mises à jour) reste facultative et échoue sans gêner l'utilisateur. | M |
| ET-082 | Isoler le contexte du rendu dans Electron, désactiver l'intégration Node dans l'interface et communiquer par des canaux typés. | M |
| ET-083 | Distribuer l'installateur par les Releases GitHub du dépôt et proposer la vérification des mises à jour (electron-updater) avec l'accord de l'utilisateur (D18). La signature de l'installateur et des mises à jour est reportée à la diffusion du logiciel à d'autres utilisateurs. | S |
| ET-084 | N'utiliser de fonction propre à Windows que dans les adaptateurs de plateforme, pour laisser la porte ouverte à macOS et Linux (ENF-10). | S |

### 5.10 Qualité, tests et sécurité

| ID | Exigence | Priorité |
| --- | --- | --- |
| ET-090 | Imposer TypeScript strict, lint et formatage automatiques, vérifiés en intégration continue sous Windows. | M |
| ET-091 | Tester chaque règle métier avec les valeurs de la section 5 du document fonctionnel comme cas de référence (ex. surcote d'un cuir de 1,5 mm : 2,36 mm avant arrondi). | M |
| ET-092 | Ajouter des tests de propriété sur la géométrie (décalage, fermeture des contours, symétrie) avec fast-check (ADR-008). | S |
| ET-093 | Ajouter des tests de bout en bout : créer une pochette, la valider, exporter le PDF et le fichier de découpe, comparer à une référence. | S |
| ET-094 | Journaliser localement les erreurs, sans données personnelles ; ne rien transmettre sans accord de l'utilisateur. | S |
| ET-095 | Écrire l'interface en français avec des textes externalisés, pour permettre d'autres langues plus tard. | C |

## 6. Flux principal de données

1. L'utilisateur saisit ou modifie un paramètre, ce qui crée une commande et un nouveau modèle.
2. Le moteur de règles calcule marges, surcotes et compensations.
3. Le module de géométrie dérive lignes de coupe, de couture, de pli et repères.
4. La validation produit les constats de conformité.
5. L'assemblage 3D est régénéré dans un worker.
6. L'éditeur 2D et la vue 3D se mettent à jour et affichent les constats.
7. Le projet est enregistré avec sa version, et la sauvegarde automatique s'exécute.
8. À l'export, le modèle validé passe par le pipeline d'export (PDF, fichier de découpe, fiche technique).

## 7. Traçabilité entre exigences fonctionnelles et paquets

| Section fonctionnelle | Paquets principaux |
| --- | --- |
| 6.1 Projet et objet | domain, persistence, ui-app |
| 6.2 Matériaux et paramètres | domain, rules |
| 6.3 Conception des pièces | geometry, ui-editor2d |
| 6.4 Compensations d'épaisseur | rules, geometry |
| 6.5 Repères et annotations | domain, geometry, ui-editor2d |
| 6.6 Contrôle de conformité | validation |
| 6.7 Prototype et versionnage | persistence, io-export |
| 6.8 Placement sur la peau | placement, ui-app |
| 6.9 Export, impression et découpe | io-export |
| 6.10 Bibliothèque et archivage | persistence |
| 6.11 Aide à l'apprentissage | ui-app |
| 6.12 Visualisation 3D | assembly3d, ui-viewer3d |
| 6.13 Import de patrons | io-import, validation |

## 8. Risques techniques

| Risque | Niveau | Parade |
| --- | --- | --- |
| Génération du modèle 3D assemblé à partir du patron (EF-110 à EF-115) : aucune bibliothèque ne la fournit | Élevé | Commencer par des objets simples (pochette, porte-cartes), pliage géométrique, élargir ensuite ; isoler dans le paquet assembly3d ; trancher tôt le niveau de réalisme |
| Robustesse du décalage de contour sur des formes complexes | Élevé | Clipper2, tests de propriété et jeu de formes difficiles |
| Fidélité d'échelle à l'impression | Élevé | Carré de calibrage (EF-080) et tests automatisés de conversion |
| Import PDF vectoriel imprécis | Moyen | Traitement au mieux, affectation manuelle (EF-133), signalement des anomalies (EF-136) |
| Maintenance des bibliothèques tierces | Moyen | Les encapsuler derrière des interfaces ; vérifier leur maintenance avant adoption |
| Dérive du périmètre de la 3D | Moyen | Cadrer le réalisme attendu avant de développer |
| Poids de l'application Electron | Faible | Acceptable pour la v1 ; à surveiller |

## 9. Décisions à valider

Les décisions sont suivies dans le registre `decisions/Registre des décisions – v1.md`.

**Décidées le 19/12/2026**

| Point | Décision | Exigences modifiées |
| --- | --- | --- |
| Web ou bureau pour la v1 | Electron, bureau seul ; noyau compatible navigateur pour une version web ultérieure (D1) | §1, §4 |
| Hors ligne | Entièrement hors ligne (D2) | ET-081 |
| Framework d'interface | React (D3) | §4 |
| Stockage | Fichiers projet + index JSON reconstructible, sans SQLite (D4) | §4, ET-063 |
| Réalisme de la 3D | Pliage géométrique (D5) ; 3D limitée à une vue pliée en v1 (D6) ; lecture seule avec sélection synchronisée (D7) | ET-042, ET-044, ET-045, ET-046 (nouvelle) |
| Arrondi des surcotes | Au 0,5 mm le plus proche par défaut, réglable (D9) | ET-032 |
| Bibliothèque de géométrie | Prototype 3.1 comparant Clipper2 en WASM, Clipper2 en TypeScript et Paper.js + paperjs-offset ; choix final dans l'ADR du lot 3.1 (D15) | §4 |
| Tolérances numériques | Comparaison 0,1 mm, flèche de discrétisation 0,05 mm ; valeurs plus fines à réévaluer après les premiers patrons (D16) | ET-021, ET-024 |
| Mises à jour et signature | GitHub Releases, mises à jour sur accord, signature reportée (D18) | ET-083 |

**Reportées après la v1**

- **Formats et machines de découpe** (D17) : SVG et DXF génériques en v1.
- **Licence** (D18) : à décider avant la sortie de la v1 ; sans effet sur l'architecture.
