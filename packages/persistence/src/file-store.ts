/**
 * Interface d'accès aux fichiers de la bibliothèque (ET-005, AP-05).
 *
 * Le noyau et l'interface ne connaissent que cette interface. Son implémentation
 * dépend de la plateforme : en v1, `platform-desktop` la fournit avec Node et
 * Electron. Tous les chemins sont relatifs au dossier de la bibliothèque et
 * utilisent « / » comme séparateur, quel que soit le système.
 */
export interface FileStore {
  /** Lit un fichier texte en UTF-8. Échoue avec `NOT_FOUND` s'il n'existe pas. */
  readText(path: string): Promise<string>;

  /**
   * Écrit un fichier texte en UTF-8 de façon atomique (ET-066) : soit l'ancien
   * contenu reste intact, soit le nouveau est complet. Crée les dossiers manquants.
   */
  writeTextAtomic(path: string, content: string): Promise<void>;

  /** Indique si un fichier ou un dossier existe. */
  exists(path: string): Promise<boolean>;

  /** Liste les noms des éléments d'un dossier, triés. Échoue avec `NOT_FOUND` s'il n'existe pas. */
  list(path: string): Promise<string[]>;
}

/** Causes d'échec communes à toutes les implémentations de `FileStore`. */
export type FileStoreErrorCode = "INVALID_PATH" | "NOT_FOUND" | "IO";

export const FILE_STORE_ERROR_CODES: readonly FileStoreErrorCode[] = [
  "INVALID_PATH",
  "NOT_FOUND",
  "IO",
];

/** Erreur levée par un `FileStore`, avec une cause exploitable par l'interface. */
export class FileStoreError extends Error {
  override readonly name = "FileStoreError";

  constructor(
    readonly code: FileStoreErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export function isFileStoreErrorCode(value: unknown): value is FileStoreErrorCode {
  return typeof value === "string" && (FILE_STORE_ERROR_CODES as readonly string[]).includes(value);
}
