# L'intégration continue (CI) expliquée

Ce guide explique ce que fait le fichier `.github/workflows/ci.yml`, comment lire ses résultats sur GitHub et quoi faire quand il échoue.

## 1. L'idée

L'intégration continue, c'est faire vérifier **chaque modification** par une machine neutre, automatiquement, au lieu de compter sur sa mémoire (« j'ai bien lancé les tests ? »). Sur GitHub, ce service s'appelle **GitHub Actions**. Il est gratuit pour un dépôt personnel, dans la limite d'un quota mensuel de minutes largement suffisant ici.

Le principe tient en trois mots :

1. **Déclencheur** : un événement sur le dépôt (un push sur `main`, une pull request).
2. **Machine** : GitHub démarre une machine virtuelle neuve (ici sous Windows), qui ne connaît rien de votre poste.
3. **Étapes** : la machine exécute une liste de commandes. Si l'une échoue, tout s'arrête et le résultat est rouge.

Comme la machine part de zéro à chaque fois, un résultat vert prouve que le projet s'installe et se vérifie **à partir du seul contenu du dépôt**. Cela détecte par exemple un fichier oublié dans un commit, ou un test qui ne passait que sur votre poste.

## 2. Le vocabulaire

| Terme                  | Sens                                                                        | Dans notre fichier                                                                                   |
| ---------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Workflow**           | Un fichier YAML dans `.github/workflows/`. Un dépôt peut en avoir plusieurs | `ci.yml`, nommé « CI »                                                                               |
| **Événement** (`on`)   | Ce qui déclenche le workflow                                                | push sur `main` ou `develop`, pull request, lancement manuel                                         |
| **Job**                | Un ensemble d'étapes qui tourne sur **une** machine                         | un seul job : `check`                                                                                |
| **Runner** (`runs-on`) | La machine virtuelle fournie par GitHub                                     | `windows-latest`                                                                                     |
| **Étape** (`steps`)    | Une commande (`run:`) ou une action toute faite (`uses:`)                   | 12 étapes                                                                                            |
| **Artefact**           | Un fichier produit par un run et gardé par GitHub, téléchargeable ensuite   | le rapport Playwright, seulement en cas d'échec                                                      |
| **Action** (`uses:`)   | Un module réutilisable publié sur GitHub, avec sa version après `@`         | `actions/checkout@v7`, `pnpm/action-setup@v6`, `actions/setup-node@v7`, `actions/upload-artifact@v7` |

## 3. Ce que fait notre workflow, étape par étape

1. **Récupérer le code** (`actions/checkout`) : copie le dépôt dans la machine virtuelle.
2. **Installer pnpm** (`pnpm/action-setup`) : lit la version dans `package.json` (champ `packageManager`), pour avoir exactement le même pnpm que vous.
3. **Installer Node.js** (`actions/setup-node`) : installe la version de Node écrite dans `.node-version` (26), la même que sur votre poste avec fnm, et garde en cache les paquets téléchargés, pour que les exécutions suivantes soient plus rapides.
4. **Installer les dépendances** (`pnpm install --frozen-lockfile`) : installe les versions exactes de `pnpm-lock.yaml`. Si ce fichier n'est pas à jour par rapport à `package.json`, l'étape échoue volontairement.
5. **Vérifier les types** (`pnpm typecheck`) : le compilateur TypeScript en mode strict.
6. **Lint et frontières** (`pnpm lint`) : ESLint, y compris la règle qui interdit au noyau de dépendre de l'interface, d'Electron ou de Node (ET-003).
7. **Vérifier le formatage** (`pnpm format:check`) : Prettier vérifie la mise en forme sans rien modifier.
8. **Tests** (`pnpm test`) : Vitest lance les tests.

9. **Compiler l'application** (`pnpm build`) : electron-vite compile le processus principal, le script de préchargement et l'interface React dans `packages/platform-desktop/out` (lot 4.2).
10. **Télécharger Electron** : récupère le programme Electron (environ 100 Mo), dont les tests ont besoin pour lancer l'application.
11. **Tests de bout en bout** (`pnpm test:e2e`) : Playwright lance la vraie application dans une fenêtre invisible, clique sur le bouton de test et vérifie que l'interface n'a pas accès à Node (ET-082).
12. **Conserver le rapport** (`actions/upload-artifact`) : ne s'exécute **que si une étape a échoué** (`if: failure()`). Il garde le rapport de Playwright et ses captures d'écran pendant 14 jours. Vous le trouvez en bas de la page du run, rubrique **Artifacts** : un zip à télécharger, puis ouvrir `index.html` dans le navigateur.

Les étapes 5 à 8 sont exactement ce que lance `pnpm check` sur votre poste. **Lancez `pnpm check` avant chaque push** : si c'est vert chez vous, ce sera presque toujours vert sur GitHub. Les étapes 9 à 11 correspondent à `pnpm build` puis `pnpm test:e2e`, à lancer quand vous touchez à la coque Electron ou à l'interface.

Deux réglages en plus :

- `concurrency` : si vous poussez deux fois de suite, la première vérification, devenue inutile, est annulée.
- `permissions: contents: read` : le workflow peut lire le code mais pas modifier le dépôt. C'est une bonne pratique de sécurité.

## 4. Voir le résultat sur GitHub

1. Ouvrez le dépôt sur GitHub, onglet **Actions**.
2. Chaque ligne est une exécution (un « run ») : ✅ vert réussi, ❌ rouge échoué, 🟡 jaune en cours.
3. Cliquez sur une exécution, puis sur le job **Vérifications (Windows)** : chaque étape s'affiche avec son journal. Une étape rouge se déplie sur le message d'erreur.
4. Le badge en haut du README affiche l'état de la dernière exécution sur `main`.

La première exécution prend en général 2 à 4 minutes (installation de Node et des paquets). Les suivantes sont plus rapides grâce au cache.

## 5. Quand c'est rouge

1. Repérez **l'étape** en rouge : son nom dit quoi corriger.
2. Lisez la fin de son journal : c'est la même erreur que vous auriez en local.
3. Reproduisez chez vous avec la commande correspondante :

| Étape rouge               | Commande locale                   | Correction habituelle                                                    |
| ------------------------- | --------------------------------- | ------------------------------------------------------------------------ |
| Installer les dépendances | `pnpm install`                    | Commiter le `pnpm-lock.yaml` mis à jour                                  |
| Vérifier les types        | `pnpm typecheck`                  | Corriger l'erreur TypeScript signalée                                    |
| Lint et frontières        | `pnpm lint`                       | Corriger le code, ou revoir l'import interdit entre paquets              |
| Vérifier le formatage     | `pnpm format:check`               | Lancer `pnpm format`, puis commiter                                      |
| Tests                     | `pnpm test`                       | Corriger le code ou le test                                              |
| Compiler l'application    | `pnpm build`                      | Corriger l'erreur de compilation signalée                                |
| Télécharger Electron      | (relancer le run)                 | Souvent une panne réseau passagère : **Re-run jobs**                     |
| Tests de bout en bout     | `pnpm build` puis `pnpm test:e2e` | Télécharger l'artefact `rapport-playwright` pour voir la capture d'écran |

4. Commitez la correction et poussez : le workflow se relance tout seul.

Pour relancer une exécution sans rien changer (par exemple après une panne passagère de GitHub) : ouvrez l'exécution, puis **Re-run jobs**.

## 6. Pour aller plus loin (plus tard)

- **Protéger `main`** : dans _Settings → Branches_, exiger que la CI soit verte avant de fusionner une pull request.
- **Ajouter des jobs** : parcours complets de bout en bout (lot 8.2), construction de l'installateur (lot 9.1).
- **Mettre à jour les actions** : elles sont épinglées sur l'empreinte de leur commit (`actions/checkout@3d3c42e5… # v7.0.1`), car une étiquette comme `v7` peut être déplacée par un attaquant. Dependabot ouvre une pull request à chaque nouvelle version : vérifiez que la CI est verte, puis fusionnez.
- **Les autres workflows** : `securite.yml` et `codeql.yml` font les contrôles de sécurité, à chaque push et chaque lundi. Ils sont expliqués dans [securite.md](securite.md).
