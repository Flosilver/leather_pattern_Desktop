// API publique du paquet persistence (ET-004).
// Lot 4.2 : interface d'accès aux fichiers et contrat avec la plateforme.
// Le format de projet et la bibliothèque arrivent au lot 5.7.
export type { PlatformBridge } from "./bridge.js";
export {
  FILE_STORE_ERROR_CODES,
  FileStoreError,
  isFileStoreErrorCode,
  type FileStore,
  type FileStoreErrorCode,
} from "./file-store.js";
export { parseRelativePath } from "./relative-path.js";
export {
  fromRemoteFileStore,
  toFileStoreResult,
  type FileStoreResult,
  type RemoteFileStore,
} from "./remote-file-store.js";
