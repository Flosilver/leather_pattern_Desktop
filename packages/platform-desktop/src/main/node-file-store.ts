/**
 * Implémentation de `FileStore` avec le système de fichiers de Node (ET-005).
 * Tous les accès restent confinés dans le dossier de la bibliothèque.
 */
import { randomBytes } from "node:crypto";
import { mkdir, open, readdir, readFile, rename, rm, stat } from "node:fs/promises";
import { dirname, join } from "node:path";

import { FileStoreError, parseRelativePath, type FileStore } from "@cuir/persistence";

/** Délais entre deux essais de remplacement, si Windows verrouille le fichier (antivirus, indexation). */
const RENAME_RETRY_DELAYS_MS = [10, 50, 100, 250, 500];

export class NodeFileStore implements FileStore {
  constructor(private readonly root: string) {}

  async readText(path: string): Promise<string> {
    const target = this.resolve(path);
    try {
      return await readFile(target, "utf8");
    } catch (error) {
      throw toFileStoreError(error, path);
    }
  }

  async writeTextAtomic(path: string, content: string): Promise<void> {
    const target = this.resolve(path);
    if (path === "") {
      throw new FileStoreError(
        "INVALID_PATH",
        "Impossible d'écrire sur le dossier de la bibliothèque.",
      );
    }
    // 1. Écrire dans un fichier temporaire, dans le même dossier que la cible
    //    (un remplacement n'est atomique qu'à l'intérieur d'un même disque).
    const temporary = `${target}.${randomBytes(6).toString("hex")}.tmp`;
    try {
      await mkdir(dirname(target), { recursive: true });
      const handle = await open(temporary, "wx");
      try {
        await handle.writeFile(content, "utf8");
        // 2. Forcer l'écriture sur le disque avant le remplacement : sans cela, une
        //    coupure de courant pourrait laisser un fichier vide (ET-066).
        await handle.sync();
      } finally {
        await handle.close();
      }
      // 3. Remplacer la cible d'un seul coup.
      await renameWithRetry(temporary, target);
    } catch (error) {
      await rm(temporary, { force: true });
      throw toFileStoreError(error, path);
    }
  }

  async exists(path: string): Promise<boolean> {
    const target = this.resolve(path);
    try {
      await stat(target);
      return true;
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") {
        return false;
      }
      throw toFileStoreError(error, path);
    }
  }

  async list(path: string): Promise<string[]> {
    const target = this.resolve(path);
    try {
      const names = await readdir(target);
      // Les fichiers temporaires d'une écriture interrompue ne sont pas montrés.
      return names.filter((name) => !name.endsWith(".tmp")).sort();
    } catch (error) {
      throw toFileStoreError(error, path);
    }
  }

  private resolve(path: string): string {
    return join(this.root, ...parseRelativePath(path));
  }
}

async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      const delay = RENAME_RETRY_DELAYS_MS[attempt];
      const retryable =
        isNodeError(error) &&
        (error.code === "EPERM" || error.code === "EBUSY" || error.code === "EACCES");
      if (!retryable || delay === undefined) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

function toFileStoreError(error: unknown, path: string): FileStoreError {
  if (error instanceof FileStoreError) {
    return error;
  }
  if (isNodeError(error) && (error.code === "ENOENT" || error.code === "ENOTDIR")) {
    return new FileStoreError("NOT_FOUND", `Introuvable : « ${path} ».`);
  }
  const detail = isNodeError(error) ? (error.code ?? error.message) : String(error);
  return new FileStoreError("IO", `Erreur d'accès à « ${path} » (${detail}).`);
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
