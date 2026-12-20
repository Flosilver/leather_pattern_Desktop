import { FileStoreError, isFileStoreErrorCode, type FileStore } from "./file-store.js";

/**
 * Réponse d'une opération de fichiers exécutée dans un autre processus.
 *
 * Les exceptions ne traversent pas bien la frontière entre processus (Electron
 * ne garde que leur message) : l'erreur voyage donc comme une donnée, avec son code.
 */
export type FileStoreResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly code: string; readonly message: string };

/** Version « à distance » de `FileStore` : chaque méthode répond par un `FileStoreResult`. */
export type RemoteFileStore = {
  readonly [K in keyof FileStore]: (
    ...args: Parameters<FileStore[K]>
  ) => Promise<FileStoreResult<Awaited<ReturnType<FileStore[K]>>>>;
};

/** Exécute une opération et transforme son issue en `FileStoreResult`. */
export async function toFileStoreResult<T>(
  operation: () => Promise<T>,
): Promise<FileStoreResult<T>> {
  try {
    return { ok: true, value: await operation() };
  } catch (error) {
    if (error instanceof FileStoreError) {
      return { ok: false, code: error.code, message: error.message };
    }
    return { ok: false, code: "IO", message: "Erreur inattendue d'accès aux fichiers." };
  }
}

/** Reconstruit un `FileStore` ordinaire, qui lève des `FileStoreError`, à partir d'un `RemoteFileStore`. */
export function fromRemoteFileStore(remote: RemoteFileStore): FileStore {
  return {
    readText: async (path) => unwrap(await remote.readText(path)),
    writeTextAtomic: async (path, content) => {
      unwrap(await remote.writeTextAtomic(path, content));
    },
    exists: async (path) => unwrap(await remote.exists(path)),
    list: async (path) => unwrap(await remote.list(path)),
  };
}

function unwrap<T>(result: FileStoreResult<T>): T {
  if (result.ok) {
    return result.value;
  }
  throw new FileStoreError(isFileStoreErrorCode(result.code) ? result.code : "IO", result.message);
}
