/**
 * Script de préchargement : le seul pont entre l'interface et le système (ET-082).
 *
 * Il tourne dans le bac à sable d'Electron, avant l'interface, et expose
 * `window.cuir` avec `contextBridge`. L'interface n'a accès ni à Node, ni à
 * `ipcRenderer` : seulement aux fonctions listées ici.
 */
import type { FileStoreResult, PlatformBridge } from "@cuir/persistence";
import { contextBridge, ipcRenderer } from "electron";

import { FILE_CHANNELS } from "../shared/channels.js";

function invoke<T>(channel: string, ...args: unknown[]): Promise<FileStoreResult<T>> {
  return ipcRenderer.invoke(channel, ...args) as Promise<FileStoreResult<T>>;
}

const bridge: PlatformBridge = {
  files: {
    readText: (path) => invoke(FILE_CHANNELS.readText, path),
    writeTextAtomic: (path, content) => invoke(FILE_CHANNELS.writeTextAtomic, path, content),
    exists: (path) => invoke(FILE_CHANNELS.exists, path),
    list: (path) => invoke(FILE_CHANNELS.list, path),
  },
};

contextBridge.exposeInMainWorld("cuir", bridge);
