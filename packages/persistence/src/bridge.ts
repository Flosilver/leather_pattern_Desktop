import type { RemoteFileStore } from "./remote-file-store.js";

/**
 * Services que la plateforme met à disposition de l'interface, sous `window.cuir`.
 *
 * Contrat partagé : `platform-desktop` le remplit dans son script de
 * préchargement, `ui-app` le consomme. Ni l'un ni l'autre ne dépend de l'autre,
 * tous deux dépendent du noyau (AP-05, ET-005).
 */
export interface PlatformBridge {
  readonly files: RemoteFileStore;
}
