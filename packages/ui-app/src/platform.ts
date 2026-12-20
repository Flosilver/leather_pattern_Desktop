import { fromRemoteFileStore, type FileStore, type PlatformBridge } from "@cuir/persistence";

declare global {
  interface Window {
    /** Pont exposé par le script de préchargement d'Electron. Absent dans un navigateur ordinaire. */
    readonly cuir?: PlatformBridge;
  }
}

/** Accès aux fichiers de la bibliothèque, ou `undefined` hors de l'application de bureau. */
export function getFileStore(): FileStore | undefined {
  return window.cuir ? fromRemoteFileStore(window.cuir.files) : undefined;
}

/** Vrai si l'interface n'a aucun accès direct à Node (ET-082). */
export function isRendererIsolated(): boolean {
  const scope = globalThis as Record<string, unknown>;
  return scope["require"] === undefined && scope["process"] === undefined;
}
