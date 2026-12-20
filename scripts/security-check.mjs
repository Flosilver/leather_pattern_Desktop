// Contrôles de sécurité du dépôt (lot 4.3, voir docs/securite.md).
// Lancé par « pnpm security » et par le workflow « Sécurité » de la CI.
// Chaque contrôle renvoie la liste de ses problèmes ; un seul problème fait échouer le script.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (path) => readFileSync(join(root, path), "utf8");

/** Les paquets du monorepo, racine comprise. */
function packageJsonPaths() {
  const packages = readdirSync(join(root, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `packages/${entry.name}/package.json`);
  return ["package.json", ...packages];
}

/** ET-110 : Electron doit rester sur une des trois dernières versions majeures (maintenues). */
async function checkElectronSupported() {
  const manifest = JSON.parse(read("packages/platform-desktop/package.json"));
  const range = manifest.devDependencies?.electron ?? "";
  const installed = Number(/(\d+)\./.exec(range)?.[1]);
  const response = await fetch("https://registry.npmjs.org/electron/latest");
  if (!response.ok) {
    return [`Impossible de joindre le registre npm (${String(response.status)}).`];
  }
  const latest = Number(String((await response.json()).version).split(".")[0]);
  const supported = [latest, latest - 1, latest - 2];
  console.log(`Electron ${String(installed)} ; versions maintenues : ${supported.join(", ")}.`);
  return supported.includes(installed)
    ? []
    : [
        `Electron ${String(installed)} n'est plus maintenu : passer au moins à Electron ${String(latest - 2)}.`,
      ];
}

/** ET-124 : le serveur de développement ne doit jamais être exposé au réseau. */
function checkNoExposedDevServer() {
  const problems = [];
  for (const path of packageJsonPaths()) {
    const scripts = JSON.parse(read(path)).scripts ?? {};
    for (const [name, command] of Object.entries(scripts)) {
      if (/(^|\s)--host\b/.test(command)) {
        problems.push(
          `${path}, script « ${name} » : --host expose le serveur de développement au réseau.`,
        );
      }
    }
  }
  return problems;
}

/** ET-120 : les réglages pnpm contre les paquets piégés doivent rester en place. */
function checkPnpmSettings() {
  const workspace = read("pnpm-workspace.yaml");
  const required = [
    [
      /^minimumReleaseAge:\s*(\d+)/m,
      (match) => Number(match[1]) >= 1440,
      "minimumReleaseAge d'au moins 1440",
    ],
    [/^trustPolicy:\s*no-downgrade/m, () => true, "trustPolicy: no-downgrade"],
    [/^blockExoticSubdeps:\s*true/m, () => true, "blockExoticSubdeps: true"],
  ];
  return required
    .filter(([pattern, isValid]) => {
      const match = pattern.exec(workspace);
      return !match || !isValid(match);
    })
    .map(([, , label]) => `pnpm-workspace.yaml doit contenir ${label}.`);
}

/** ET-121 : chaque action GitHub doit être épinglée sur l'empreinte complète d'un commit. */
function checkPinnedActions() {
  const problems = [];
  const directory = ".github/workflows";
  for (const file of readdirSync(join(root, directory))) {
    const lines = read(`${directory}/${file}`).split("\n");
    lines.forEach((line, index) => {
      const uses = /^\s*-?\s*uses:\s*([^\s#]+)/.exec(line)?.[1];
      if (uses && !uses.startsWith("./") && !/@[0-9a-f]{40}$/.test(uses)) {
        problems.push(
          `${directory}/${file}:${String(index + 1)} : « ${uses} » n'est pas épinglée par empreinte.`,
        );
      }
    });
  }
  return problems;
}

const problems = [
  ...(await checkElectronSupported()),
  ...checkNoExposedDevServer(),
  ...checkPnpmSettings(),
  ...checkPinnedActions(),
];

if (problems.length > 0) {
  console.error(`\n${String(problems.length)} problème(s) de sécurité :`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}
console.log("✓ Contrôles de sécurité du dépôt : tout est en ordre.");
