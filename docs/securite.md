# La sécurité du projet expliquée

Ce guide relie les exigences de sécurité (ET-100 à ET-125, section 5.11 des exigences techniques) aux contrôles qui les vérifient automatiquement. Il explique aussi les réglages à faire une fois dans GitHub.

## 1. L'idée

Le logiciel est hors ligne et utilisé par une seule personne. Les attaques réalistes passent donc par trois portes :

1. **un fichier ouvert** : un SVG, un DXF ou un projet reçu d'un tiers et piégé ;
2. **une mise à jour** : tant que l'installateur n'est pas signé, une version piégée publiée à votre place ;
3. **une dépendance** : un paquet npm ou une action GitHub compromis par son auteur ou un pirate.

La défense repose sur deux principes :

- **Isoler** : l'interface n'a aucun droit. Même si du code malveillant s'y exécutait, il ne pourrait ni lire le disque, ni joindre Internet, ni ouvrir une fenêtre.
- **Vérifier en continu** : la CI rejoue les contrôles à chaque push, et chaque lundi même sans push, car une faille peut être publiée sur une dépendance alors que notre code n'a pas changé.

## 2. Les trois workflows

| Workflow     | Fichier        | Quand                                | Ce qu'il vérifie                                                                                               |
| ------------ | -------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| **CI**       | `ci.yml`       | push, pull request                   | Types, lint, tests, compilation et tests de bout en bout, y compris les tests « d'attaque »                    |
| **Sécurité** | `securite.yml` | push, pull request, **chaque lundi** | Version d'Electron maintenue, réglages pnpm, actions épinglées, `pnpm audit`, analyse des workflows par zizmor |
| **CodeQL**   | `codeql.yml`   | push, pull request, **chaque lundi** | Failles connues dans notre code TypeScript et nos workflows                                                    |

À cela s'ajoute **Dependabot** (`.github/dependabot.yml`). Chaque lundi, il ouvre des pull requests pour mettre à jour les dépendances et les actions. La CI les vérifie. **Vous décidez de les fusionner.**

## 3. Quelle exigence est vérifiée où

| Exigence                                   | Contrôle automatique                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| ET-100 Liste fermée de fonctions           | Test de bout en bout « l'interface est isolée de Node »                                    |
| ET-101 Revalidation des demandes           | Tests unitaires `ipc.test.ts` (origine, arguments)                                         |
| ET-102 Erreurs sans détail interne         | Tests unitaires `remote-file-store.test.ts`                                                |
| ET-103 Contrats dans le noyau              | Lint, règle de frontières entre paquets                                                    |
| ET-104 Fichiers confinés à la bibliothèque | Tests unitaires `relative-path.test.ts` et `node-file-store.test.ts`, test de bout en bout |
| ET-106 Durcissement d'Electron             | Tests « d'attaque » `securite.e2e.ts` : fenêtre, navigation, CSP, eval, permissions        |
| ET-107 Protocole `app://`                  | Tests « d'attaque » et tests unitaires `app-url.test.ts`                                   |
| ET-110 Electron maintenu                   | `scripts/security-check.mjs`, chaque lundi                                                 |
| ET-119 Fichier de verrouillage             | `pnpm install --frozen-lockfile` dans la CI                                                |
| ET-120 Réglages pnpm                       | `scripts/security-check.mjs`, et pnpm lui-même à chaque installation                       |
| ET-121 Actions épinglées                   | `scripts/security-check.mjs` et zizmor                                                     |
| ET-122 Audit des dépendances               | `pnpm audit --audit-level high`, chaque lundi                                              |
| ET-124 Serveur de développement local      | `scripts/security-check.mjs`                                                               |
| ET-125 Aucune requête réseau               | Test « d'attaque » sur `fetch` vers https, http et file                                    |
| Toutes, dans notre code                    | CodeQL, chaque lundi                                                                       |

**Plus tard, dans leur lot :**

- ET-105, ET-114 et ET-125 (journaux) : lot 5.7 ;
- ET-111 à ET-113 : lot 7.3, avec des fichiers piégés générés automatiquement ;
- ET-116 : lots 7.1 et 7.2 ;
- ET-108, ET-109 et ET-117 : lot 9.1, sur l'application installée.

**Ce qui n'est pas automatisable :** ET-118 et ET-123 dépendent de réglages de votre compte GitHub (section 5).

## 4. Sur votre poste

```sh
pnpm security   # mêmes contrôles que le workflow « Sécurité » (sauf zizmor)
pnpm build
pnpm test:e2e   # tests de bout en bout, dont les tests « d'attaque »
```

**Les tests « d'attaque »** (`packages/platform-desktop/e2e/securite.e2e.ts`) se mettent à la place d'un code malveillant qui aurait réussi à s'exécuter dans l'interface. Ils essaient d'ouvrir une fenêtre, de naviguer vers un site, d'envoyer une requête, de lire `C:\Windows\win.ini`, d'injecter un script ou de demander une permission. Chaque tentative doit échouer.

## 5. Réglages GitHub à faire une fois

Ouvrez le dépôt sur GitHub, puis l'onglet **Settings**.

1. **Advanced Security** (ou « Code security », selon l'interface) : activez **Dependabot alerts**, **Dependabot security updates**, **Secret Protection** et **Push protection**. Pour un dépôt public, ces fonctions sont gratuites. La protection au push refuse un commit qui contient un mot de passe ou un jeton (ET-123).
2. **Rules → Rulesets → New branch ruleset**, nommé « Protection main et develop » :
   - cibles : `main` et `develop` ;
   - cochez **Restrict deletions** et **Block force pushes** ;
   - cochez **Require status checks to pass**, en ajoutant « Vérifications (Windows) » et « Dépendances et réglages du dépôt ».

   Vous pourrez toujours pousser, mais plus effacer l'historique, et une pull request ne pourra être fusionnée que si la CI est verte (ET-118).

3. **Votre compte** (photo en haut à droite, **Settings → Password and authentication**) : activez la **double authentification** si ce n'est pas déjà fait (ET-118).

## 6. Quand c'est rouge

| Étape rouge            | Ce que ça veut dire                                            | Que faire                                                                                             |
| ---------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Contrôles du dépôt     | Le script liste chaque problème avec son fichier               | Corriger le point signalé. Pour Electron, monter de version (souvent via une pull request Dependabot) |
| Audit des dépendances  | Une dépendance a une faille haute ou critique connue           | Fusionner la pull request de Dependabot si elle existe, sinon `pnpm update <paquet>`                  |
| Analyser les workflows | zizmor a trouvé un piège dans un workflow                      | Lire le lien d'aide affiché à côté de l'alerte                                                        |
| CodeQL                 | Une alerte apparaît dans l'onglet **Security → Code scanning** | Ouvrir l'alerte : elle montre la ligne et explique la correction                                      |
| Tests de bout en bout  | Une protection de l'interface ne tient plus                    | Télécharger l'artefact `rapport-playwright`                                                           |

Une faille sans correctif disponible peut arriver. Dans ce cas, notez-la dans le registre des décisions, avec la raison pour laquelle elle ne nous concerne pas, ou le contournement retenu.
