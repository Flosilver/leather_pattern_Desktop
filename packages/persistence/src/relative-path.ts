import { FileStoreError } from "./file-store.js";

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$/i;
// Caractères interdits dans un nom de fichier Windows, et caractères de contrôle.
// eslint-disable-next-line no-control-regex
const FORBIDDEN_CHARS = /[<>:"|?*\u0000-\u001f]/;
const MAX_PATH_LENGTH = 200;

/**
 * Vérifie un chemin relatif au dossier de la bibliothèque et le découpe en segments.
 *
 * Refuse tout chemin qui pourrait sortir de ce dossier ou poser problème sous
 * Windows : chemin absolu, lettre de lecteur, « .. », noms réservés (CON, NUL…),
 * caractères interdits, point ou espace final. C'est la première barrière contre
 * un accès arbitraire au disque depuis l'interface (ET-082).
 *
 * La chaîne vide désigne le dossier de la bibliothèque lui-même (utile pour `list`).
 */
export function parseRelativePath(path: string): string[] {
  if (path.length > MAX_PATH_LENGTH) {
    throw invalid(path, `plus de ${String(MAX_PATH_LENGTH)} caractères`);
  }
  if (path === "") {
    return [];
  }
  if (path.includes("\\")) {
    throw invalid(path, "utiliser « / » comme séparateur");
  }
  if (path.startsWith("/")) {
    throw invalid(path, "chemin absolu");
  }

  const segments = path.split("/");
  for (const segment of segments) {
    if (segment === "" || segment === "." || segment === "..") {
      throw invalid(path, `segment « ${segment} » interdit`);
    }
    if (FORBIDDEN_CHARS.test(segment)) {
      throw invalid(path, "caractère interdit");
    }
    if (WINDOWS_RESERVED.test(segment)) {
      throw invalid(path, `nom réservé par Windows « ${segment} »`);
    }
    if (segment.endsWith(".") || segment.endsWith(" ")) {
      throw invalid(path, "un nom ne peut pas finir par un point ou une espace");
    }
  }
  return segments;
}

function invalid(path: string, reason: string): FileStoreError {
  return new FileStoreError("INVALID_PATH", `Chemin refusé « ${path} » : ${reason}.`);
}
