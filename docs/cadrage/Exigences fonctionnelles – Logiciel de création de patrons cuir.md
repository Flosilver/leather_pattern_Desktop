# Exigences fonctionnelles – Logiciel de création de patrons cuir

Document de spécification fonctionnelle, version 0.4 du 20/12/2026 (décisions D1 à D18 du registre `decisions/Registre des décisions – v1.md` et périmètre v1 du 20/12/2026, `planification/Validation du lot 1 – périmètre v1 et règles métier.md`, intégrés). Source : la synthèse « Créer un patron en maroquinerie » (article Crea-Cuir). Les règles métier chiffrées viennent de cette source ; les choix de produit (priorités, formats, parcours) sont des propositions à valider.

## 1. Contexte et objectifs

Le patron en maroquinerie n'est pas une simple forme : c'est un document technique qui porte la ligne de coupe, la marge de couture, les lignes de pli, les repères d'assemblage et les annotations. Il doit en plus intégrer le volume du cuir (surcotes de pli, enroulements, soufflets), ce qui rend le tracé manuel long et source d'erreurs.

Le logiciel vise à :

- générer et vérifier un patron à partir des dimensions de l'objet fini et des paramètres de fabrication ;
- appliquer automatiquement les règles métier (marges, surcotes, compensations, rayons de pli) ;
- produire un patron complet, annoté et exportable à l'échelle 1:1 ;
- accompagner la validation par prototype et conserver l'historique des corrections ;
- visualiser en 3D l'objet assemblé à partir du patron, pour contrôler volumes, plis et assemblage avant la découpe du cuir ;
- aider au placement des pièces sur la peau (zones, sens du fil).

## 2. Périmètre

**Dans le périmètre** : conception 2D de pièces à plat, règles de compensation, contrôle de conformité, versionnage, export d'impression et de découpe, visualisation 3D de l'objet assemblé, aide au placement sur la peau.

**Hors périmètre (v1)** : gestion de stock de cuir, devis et chiffrage, pilotage direct de machines de découpe industrielles, nesting industriel automatisé, simulation physique du comportement du cuir, versions macOS et Linux.

## 3. Utilisateurs cibles

| Profil | Besoin principal |
| --- | --- |
| Débutant en maroquinerie | Être guidé, obtenir un patron correct sans connaître toutes les règles |
| Artisan confirmé | Gagner du temps, tester des variantes, garder une bibliothèque de patrons |
| Petit atelier / petite série | Patrons de référence versionnés, export vers découpe numérique |

## 4. Glossaire

| Terme | Définition |
| --- | --- |
| Forme nette | Contour de la pièce sans marge ni surcote |
| Ligne de coupe | Contour réel découpé dans le cuir |
| Ligne de couture | Ligne des points, parallèle au bord à la distance de marge |
| Ligne de pli | Ligne où le cuir est plié ou rainé |
| Surcote | Longueur ajoutée côté extérieur d'un pli pour compenser l'épaisseur |
| Repère | Encoche ou croix servant à aligner deux pièces |
| Sens du fil | Direction de plus grande résistance, de l'encolure à la queue |
| Croupon, flancs, collet, pointes | Zones de la peau aux propriétés différentes |

## 5. Règles métier de référence

Ces règles doivent être paramétrables, avec les valeurs ci-dessous comme valeurs par défaut. Valeurs par défaut et plages validées par l'expert métier le 20/12/2026 (lot 1.4).

| Réf. | Règle | Source | Valeur par défaut | Plage autorisée |
| --- | --- | --- | --- | --- |
| RM-01 | Marge couture sellier main | 4 mm (3 à 5 mm) | 4 mm | 3 à 5 mm |
| RM-02 | Marge couture machine sur cuir fin | 5 à 8 mm | 6 mm | 5 à 8 mm |
| RM-03 | Marge couture collée-surjetée | 2 à 3 mm | 2,5 mm | 2 à 3 mm |
| RM-04 | Assemblage bord à bord | 0 mm | 0 mm | fixe |
| RM-05 | Surcote de pli, côté extérieur | π × épaisseur ÷ 2 (≈ 1,5 mm pour 1 mm ; 2,5 mm pour 1,5 mm ; 3 mm pour 2 mm ; 5 mm pour 3 mm) | Formule, arrondie au 0,5 mm le plus proche (D9) | arrondi : aucun, 0,1 ou 0,5 mm |
| RM-06 | Rayon intérieur minimal d'un pli | 1,5 à 2 × l'épaisseur (2 à 3 mm pour 1,5 mm) | Bloquant sous 1,5 × e ; avertissement entre 1,5 et 2 × e | coefficients réglables |
| RM-07 | Amincissement (refendage) à la ligne de pli | Au-delà de 1,5 mm d'épaisseur | Signalé quand e > 1,5 mm | seuil 1 à 3 mm |
| RM-08 | Enroulement sur barre fine (Ø ≈ 3 mm) | + 10 à 12 mm | + 11 mm | 10 à 12 mm |
| RM-09 | Enroulement sur anneau ou barreau épais (Ø 5 à 8 mm) | + 18 à 25 mm | Proportionnel au diamètre : + 18 mm à Ø 5, + 25 mm à Ø 8 | 18 à 25 mm |
| RM-08/09 | Enroulement, Ø entre 3 et 5 mm | non donné | Interpolation linéaire entre + 11 et + 18 mm (D11) | modifiable |
| RM-10 | Largeur utile d'un soufflet | Largeur visible – 2 × épaisseur | Formule | fixe |
| RM-11 | Profondeur des encoches | 2 à 3 mm | 2,5 mm | 2 à 3 mm |
| RM-12 | Espacement des encoches sur une courbe | 5 à 8 cm | 6 cm | 5 à 8 cm |
| RM-13 | Orientation des pièces en traction (anses, pattes) | Dans le sens du fil | Avertissement si la flèche de sens du fil s'écarte de plus de 15° de l'axe de traction | tolérance d'angle réglable |

## 6. Exigences fonctionnelles

Priorités : **M** = indispensable (Must), **S** = important (Should), **C** = souhaitable (Could), W = reporté, hors v1 (Won't have).

### 6.1 Projet et définition de l'objet

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-001 | Créer un projet d'objet (pochette, porte-cartes, portefeuille, sac, etc.) avec nom, description et date. | M |
| EF-002 | Saisir les dimensions finales intérieures de l'objet (largeur, hauteur, profondeur) ; le logiciel part de l'intérieur vers l'extérieur. | M |
| EF-003 | Proposer un modèle d'objet pré-paramétré : la pochette à rabat en v1 (D13). Le porte-cartes et la pochette rectangulaire suivront en v1.1 ; les autres objets se construisent par pièces libres (EF-004). | M |
| EF-004 | Décomposer un objet en pièces (corps avant, corps arrière, rabat, soufflets, pattes) et gérer chaque pièce séparément. | M |
| EF-005 | Dupliquer un projet pour créer une variante (autres dimensions, autre cuir). | S |

### 6.2 Matériaux et paramètres de fabrication

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-010 | Définir l'épaisseur du cuir par pièce (valeur en mm) : une épaisseur par pièce, plus des zones d'amincissement locales (refendage aux plis, RM-07). Pas de zones d'épaisseur libres en v1 (D12). | M |
| EF-011 | Choisir le type de couture par bord ou par assemblage (sellier main, machine, collée-surjetée, bord à bord) et appliquer la marge correspondante (RM-01 à RM-04). La marge s'applique aux bords cousus ; les bords libres reçoivent un débord de tranche réglable, 0 mm par défaut (D10). | M |
| EF-012 | Surcharger la marge par défaut dans la plage autorisée ; avertir si la valeur sort de la plage. | M |
| EF-013 | Gérer une bibliothèque de quincaillerie (D-ring, passant, boucle, barre, anneau) avec diamètre de barre ou de barreau. | S |
| EF-014 | Gérer un profil de cuir (type, épaisseur typique, zone de la peau recommandée). | W |

### 6.3 Conception des pièces

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-020 | Dessiner une forme nette : rectangles paramétriques, formes avec angles et courbes, coins arrondis. | M |
| EF-021 | Générer automatiquement la ligne de coupe (contour avec marges) à partir de la forme nette et des types de couture. | M |
| EF-022 | Générer automatiquement la ligne de couture, parallèle au bord à la distance de marge, avec rendu en pointillés. | M |
| EF-023 | Placer des lignes de pli avec rendu en tirets, positionnées avec précision (saisie numérique). | M |
| EF-024 | Garantir des angles droits à 90° sur demande et permettre le contrôle des angles. Passée en M pour permettre le statut « validé » en v1 (P2). | M |
| EF-025 | Tracer des courbes régulières (arcs, courbes de Bézier) avec contrôle de régularité du bord. | S |
| EF-026 | Appliquer symétrie, duplication miroir et répétition d'une pièce (× 2). | S |
| EF-027 | Éditer le patron de façon non destructive : toute modification de dimension recalcule marges, surcotes et repères. | M |

### 6.4 Compensations d'épaisseur

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-030 | Calculer la surcote de pli (RM-05) à partir de l'épaisseur et l'ajouter côté extérieur du pli. Par défaut, la valeur est arrondie au 0,5 mm le plus proche ; l'arrondi est réglable (aucun, 0,1 mm, 0,5 mm) et la valeur exacte reste visible dans le détail du calcul (D9). | M |
| EF-031 | Calculer et appliquer la compensation d'enroulement selon le diamètre de la quincaillerie (RM-08, RM-09). Entre Ø 3 et 5 mm, la compensation est interpolée linéairement entre RM-08 et RM-09 et reste modifiable (D11) ; une formule géométrique (longueur enroulée calculée depuis le diamètre et l'épaisseur) est prévue pour une version ultérieure. | M |
| EF-032 | Calculer la largeur utile d'un soufflet et la profondeur intérieure réelle (RM-10). | M |
| EF-033 | Vérifier le rayon intérieur de chaque pli par rapport à l'épaisseur (RM-06) et alerter en cas de risque de craquelure. | M |
| EF-034 | Signaler les plis sur cuir de plus de 1,5 mm et proposer une zone d'amincissement à la ligne de pli (RM-07). | S |
| EF-035 | Afficher le détail de chaque compensation appliquée (formule, valeur, pièce concernée) pour que l'utilisateur la comprenne. | S |

### 6.5 Repères et annotations

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-040 | Placer des encoches ou des croix sur le bord des pièces, profondeur de 2 à 3 mm (RM-11). | M |
| EF-041 | Proposer automatiquement l'axe de symétrie (encoche centrale) et un espacement régulier sur les courbes (RM-12). | S |
| EF-042 | Associer des repères appariés entre deux pièces à assembler et vérifier que les longueurs correspondantes concordent. Passée en M pour permettre le statut « validé » en v1 (P2). | M |
| EF-043 | Annoter chaque pièce : nom, quantité, flèche de sens du fil, épaisseur recommandée, version et date. Ces champs sont obligatoires pour exporter un patron « final ». | M |
| EF-044 | Générer l'annotation de version et de date automatiquement à chaque enregistrement. | S |

### 6.6 Contrôle de conformité du patron

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-050 | Exécuter un contrôle de conformité regroupant les règles de la section 5 et produire un rapport (conforme, avertissement, bloquant). | M |
| EF-051 | Contrôler la complétude : lignes de coupe, de couture et de pli présentes, repères posés, annotations renseignées. | M |
| EF-052 | Contrôler l'exactitude dimensionnelle : dimensions intérieures conformes à la saisie, marges dans la plage, surcotes et compensations appliquées. | M |
| EF-053 | Contrôler la qualité du tracé : bords continus, absence de dents ou de ruptures, angles droits vérifiés. Passée en M pour permettre le statut « validé » en v1 (P2). | M |
| EF-054 | Contrôler la cohérence d'assemblage : longueurs de bords cousus ensemble équivalentes, repères appariés. | S |
| EF-055 | Attribuer un statut au patron (brouillon, prototype à valider, validé) ; seul un patron « validé » peut être exporté comme patron de référence. | M |

### 6.7 Prototype, validation et versionnage

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-060 | Exporter une version « prototype » en papier (échelle 1:1, avec indications d'assemblage). | M |
| EF-061 | Saisir le retour du prototype : valeur ajoutée ou retirée, pièce concernée, raison. | M |
| EF-062 | Appliquer une correction à la pièce et reporter automatiquement la modification dans la version suivante. | M |
| EF-063 | Conserver l'historique de versions avec la liste des corrections et leur justification. | M |
| EF-064 | Comparer deux versions d'un patron (superposition, liste des écarts). | C |
| EF-065 | Enregistrer un journal des problèmes rencontrés par projet pour éviter de répéter les mêmes erreurs. | C |

### 6.8 Placement sur la peau

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-070 | Représenter une peau avec ses zones (croupon, flancs, collet, pointes) et la direction du sens du fil. | S |
| EF-071 | Placer les pièces sur la peau avec rotation, en respectant le sens du fil indiqué sur chaque pièce (RM-13). | S |
| EF-072 | Recommander une zone par type de pièce (pièces nobles sur le croupon, soufflets sur les flancs, pièces décoratives sur le collet) et signaler les placements à éviter (pointes pour les zones de traction). | S |
| EF-073 | Importer une photo de peau et définir une zone utilisable en excluant les défauts. | W |
| EF-074 | Optimiser le placement pour réduire les chutes (nesting simple). | W |

### 6.9 Export, impression et découpe

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-080 | Exporter en PDF à l'échelle 1:1, avec calibrage de contrôle (carré de référence à mesurer). | M |
| EF-081 | Imprimer sur A4 et A3, avec découpage automatique en tuiles et repères de raccord pour les grandes pièces. | M |
| EF-082 | Exporter en SVG et DXF pour découpe numérique (laser, table de découpe) et outils de dessin tiers. | M |
| EF-083 | Différencier visuellement ligne de coupe, de couture et de pli à l'export (trait continu, pointillés, tirets). | M |
| EF-084 | Exporter une fiche technique du patron (pièces, quantités, épaisseurs, marges, compensations, version). | S |
| EF-085 | Générer une planche de patrons pour carton épais ou plastique rigide, avec avertissement si la pièce excède le format du support. | S |
| EF-086 | Séparer dans le fichier de découpe les opérations par calque ou par couleur : découpe (ligne de coupe), gravure ou marquage (couture, pli, repères) et annotations. | M |
| EF-087 | Appliquer une compensation du trait de découpe (largeur de coupe), paramétrable, pour que le gabarit découpé respecte les dimensions du patron. | S |
| EF-088 | Choisir la matière et l'épaisseur du gabarit à découper (carton, plexiglas ou autre matière rigide) et contrôler que les pièces tiennent dans les dimensions de la plaque. | S |
| EF-089 | Prévisualiser le fichier de découpe avant export : opérations par calque, dimensions, position des pièces sur la plaque. | S |

### 6.10 Bibliothèque et archivage

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-090 | Enregistrer chaque patron dans une bibliothèque personnelle, propre à chaque utilisateur et consultable (recherche par nom, objet, version). | M |
| EF-091 | Conserver les patrons des premiers essais avec leurs corrections annotées. | S |
| EF-092 | Importer et exporter un projet complet (fichier de projet) pour sauvegarde et partage. | S |
| EF-093 | Partager un patron en lecture seule via un lien ou un fichier. | W |
| EF-094 | Créer un nouveau projet à partir d'un patron de la bibliothèque : le patron est copié et le nouveau projet est sauvegardé séparément, sans affecter l'original. | M |
| EF-095 | Conserver le patron de référence intact dans la bibliothèque et garder, pour chaque projet créé par copie, un lien vers son patron d'origine. | S |

### 6.11 Aide à l'apprentissage

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-100 | Parcours guidé en 7 étapes pour un premier patron (dimensions, pièces, tracé, prototype, correction, report, placement). | S |
| EF-101 | Aide contextuelle : chaque règle ou alerte renvoie à une explication courte (pourquoi cette marge, pourquoi cette surcote). | S |
| EF-102 | Projets d'exemple (porte-cartes, pochette rectangulaire) pour démarrer avec des pièces simples. | C |

### 6.12 Visualisation 3D

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-110 | Générer automatiquement un modèle 3D de l'objet assemblé à partir des pièces du patron, de leurs lignes de pli et de leurs assemblages. | M |
| EF-111 | Afficher le modèle dans une vue 3D interactive : rotation, zoom, déplacement et vues prédéfinies (face, dessus, côté). | M |
| EF-112 | Mettre à jour la vue 3D automatiquement à chaque modification d'une dimension, d'une marge, d'une épaisseur ou d'une compensation. | M |
| EF-113 | Restituer l'épaisseur réelle du cuir (volume de chaque pièce) et matérialiser les coutures le long des lignes de couture. Reporté en v1.1 (D6). | W |
| EF-114 | Représenter les plis avec le rayon intérieur calculé et signaler en 3D les plis sous le rayon minimal (RM-06). Reporté en v1.1 (D6). | W |
| EF-115 | Visualiser l'effet des compensations (surcotes de pli, enroulements, soufflets), dont la profondeur intérieure réelle d'un soufflet (RM-10). Reporté en v1.1 (D6). | W |
| EF-116 | Afficher les repères appariés sur le modèle 3D et mettre en évidence les bords cousus dont les longueurs ne concordent pas (lien avec EF-054). Reporté en v1.1 (D6). | W |
| EF-117 | Mesurer sur le modèle 3D les dimensions intérieures et extérieures et les comparer aux dimensions saisies (EF-002). Reporté en v1.1 (D6). | W |
| EF-118 | Appliquer un aspect visuel : couleur du cuir, couleur de tranche, fil de couture, quincaillerie positionnée (D-ring, boucle, passant). | C |
| EF-119 | Animer le pliage et l'assemblage pas à pas, du patron à plat jusqu'à l'objet fini, pour comprendre l'ordre de montage. | W |
| EF-120 | Proposer une vue éclatée et une vue en coupe pour inspecter l'intérieur de l'objet (poches, soufflets). | W |
| EF-121 | Vérifier l'ajustement d'un contenu (cartes, téléphone) à l'aide d'un volume de référence placé dans l'objet. | W |
| EF-122 | Exporter une image de la vue 3D et un modèle 3D pour le partage. | C |
| EF-123 | Garder la vue 3D en lecture seule (aucune modification du patron depuis la 3D) et synchroniser la sélection : choisir une pièce ou un bord en 3D le sélectionne dans l'éditeur 2D, et inversement (D7). | M |

### 6.13 Import de patrons

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-130 | Importer un patron existant dans un nouveau projet à partir d'un fichier vectoriel : SVG et DXF en v1 ; l'import de PDF vectoriel est prévu dans une version ultérieure (P1). | M |
| EF-131 | Importer un patron papier numérisé (photo ou scan) et le mettre à l'échelle à partir d'une cote connue ou d'un carré de référence. | C |
| EF-132 | Contrôler l'échelle et l'unité à l'import (mm, cm, pouces) et afficher les dimensions détectées avant validation. | M |
| EF-133 | Affecter chaque tracé importé à un type de ligne (coupe, couture, pli, repère) par sélection manuelle. | M |
| EF-134 | Proposer automatiquement cette affectation à partir du style de trait (continu, pointillés, tirets) ou des calques du fichier. | C |
| EF-135 | Convertir les tracés importés en pièces éditables (forme nette, marges, lignes de pli, repères) rattachées au projet. | M |
| EF-136 | Signaler les anomalies de tracé à l'import : contours ouverts, doublons, lignes non fermées. | S |
| EF-137 | Exécuter le contrôle de conformité (EF-050) sur le patron importé et lister ce qui manque (annotations, sens du fil, épaisseur, repères). | S |
| EF-138 | Créer l'import comme un projet indépendant : le fichier source n'est jamais modifié. | M |
| EF-139 | Enregistrer le patron importé dans la bibliothèque (EF-090) avec version et date. | C |

### 6.14 Assemblage des pièces

| ID | Exigence | Priorité |
| --- | --- | --- |
| EF-140 | Déclarer deux bords cousus ensemble en sélectionnant, dans l'éditeur 2D, un bord d'une pièce puis un bord d'une autre pièce ; l'association est enregistrée dans le projet et alimente l'assemblage 3D. | M |
| EF-141 | Afficher la correspondance des coutures déclarées : bords appariés colorés et repères en 2D, liaison visible en 3D, avec mise à jour en direct pendant la sélection. | S |
| EF-142 | Contrôler la concordance des longueurs des deux bords cousus ensemble et signaler tout écart au-delà d'une tolérance paramétrable (lien avec EF-054). | S |
| EF-143 | Gérer les coutures partielles (portion d'un bord) et l'angle entre les pièces assemblées, déduit par défaut de la forme à fermer et modifiable. | S |

## 7. Exigences non fonctionnelles

| ID | Exigence |
| --- | --- |
| ENF-01 | **Précision** : calculs et tracés au dixième de millimètre ; unité d'affichage en mm avec choix cm. |
| ENF-02 | **Fidélité d'impression** : l'échelle 1:1 est garantie à l'export et contrôlable par un calibrage. |
| ENF-03 | **Traçabilité** : chaque modification est horodatée et rattachée à une version. |
| ENF-04 | **Paramétrage** : toutes les règles de la section 5 sont modifiables, avec retour aux valeurs par défaut. |
| ENF-05 | **Utilisabilité** : un débutant produit un premier patron conforme sans lire de documentation externe. En v1, cet objectif repose sur des messages de conformité explicites (ET-033) ; l'aide contextuelle et le parcours guidé (EF-100, EF-101, en S) le complètent en v1.1 (P3). |
| ENF-06 | **Interopérabilité** : formats ouverts (PDF, SVG, DXF) ; aucune dépendance à un logiciel de dessin payant. |
| ENF-07 | **Performance** : recalcul du patron en moins d'une seconde lors d'une modification de dimension. |
| ENF-08 | **Persistance** : sauvegarde automatique des projets ; le logiciel fonctionne entièrement hors ligne (D2). |
| ENF-09 | Performance 3D : rotation et zoom fluides sur un poste courant, vue 3D mise à jour en moins de 2 secondes après une modification de dimension (seuils à valider). |
| ENF-10 | Plateforme : fonctionnement principal sous Windows. Les versions macOS et Linux sont envisagées bien plus tard et sont hors de la v1. La v1 est une application de bureau ; aucune version web n'est prévue en v1 (D1). |

## 8. Critères d'acceptation d'un patron « validé »

Un patron ne passe au statut validé que si toutes les conditions suivantes sont remplies :

1. Chaque pièce a sa ligne de coupe, sa ligne de couture (si applicable) et ses lignes de pli.
2. Les repères d'assemblage sont présents et appariés.
3. Les cinq annotations (nom, quantité, sens du fil, épaisseur, version et date) sont renseignées.
4. Les dimensions intérieures calculées correspondent à celles de l'objet fini.
5. La marge de couture est dans la plage du type de couture choisi.
6. Les surcotes de pli, compensations d'enroulement et de soufflet sont appliquées.
7. Aucun pli ne descend sous le rayon minimal (RM-06).
8. Les angles prévus à 90° sont vérifiés et les bords sont continus.
9. Un prototype en papier a été assemblé et ses corrections sont reportées dans la version courante.

## 9. Hypothèses et points à clarifier

Les points de cette section sont suivis dans le registre `decisions/Registre des décisions – v1.md`.

**Décidés le 19/12/2026**

| Point | Décision | Exigences modifiées |
| --- | --- | --- |
| Plateforme et hors ligne | Application de bureau Windows, sans version web en v1, entièrement hors ligne (D1, D2) | ENF-08, ENF-10 |
| Arrondi des surcotes | Arrondi au 0,5 mm le plus proche par défaut, réglable (D9) | EF-030 |
| Application des marges | Marge sur les bords cousus ; débord de tranche réglable sur les bords libres, 0 mm par défaut (D10) | EF-011 |
| Diamètres d'enroulement intermédiaires | Interpolation linéaire entre RM-08 et RM-09, modifiable ; formule géométrique dans une version ultérieure (D11) | EF-031 |
| Épaisseur variable | Une épaisseur par pièce + zones d'amincissement locales (D12) | EF-010 |
| Types d'objets de la v1 | Pochette à rabat préréglée + pièces libres ; porte-cartes et pochette rectangulaire en v1.1 (D13) | EF-003 |
| Périmètre industriel | Export SVG et DXF en v1 ; pas d'export AI (format propriétaire, ENF-06) ; nesting reporté (EF-074) (D14) | – |
| Réalisme de la 3D | Pliage géométrique, sans simulation physique (D5) | – |
| Étendue de la 3D en v1 | 3D limitée : vue pliée interactive (EF-110 à 112) ; épaisseur, coutures, alertes, compensations, repères et mesures en 3D en v1.1 (D6) | EF-113 à 117 |
| Sens de l'interaction 3D | Lecture seule avec sélection synchronisée 2D ↔ 3D (D7) | EF-123 (nouvelle) |
| Formats d'import | SVG et DXF en v1 ; PDF vectoriel dans une version ultérieure (P1) | EF-130 |
| Statut « validé » en v1 | EF-024, EF-042 et EF-053 passent en M pour que les 9 critères de la section 8 soient contrôlables (P2) | EF-024, EF-042, EF-053 |
| Utilisabilité débutant | Aide contextuelle et parcours guidé restent en S ; ENF-05 complet visé en v1.1 (P3) | ENF-05 |
| Rendu et échange 3D | Textures, couleurs et export 3D reportés après la v1 ; glTF privilégié le moment venu (D8) | EF-118, EF-122 |

**Encore ouverts**

- **Formats et machines de découpe** : reporté après la v1 ; la v1 produit du SVG et du DXF génériques séparés par calques (D17).
