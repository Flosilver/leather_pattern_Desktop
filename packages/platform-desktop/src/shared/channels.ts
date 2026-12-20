/**
 * Noms des canaux IPC entre l'interface et le processus principal (ET-082, ADR-009).
 *
 * Le préchargement et le processus principal importent ce fichier, ce qui garde
 * les deux côtés d'accord. Chaque canal répond par un `FileStoreResult`
 * (voir @cuir/persistence). Les schémas des arguments vivent côté processus
 * principal (main/ipc.ts), le seul qui doit s'en servir.
 */
export const FILE_CHANNELS = {
  readText: "cuir:files:readText",
  writeTextAtomic: "cuir:files:writeTextAtomic",
  exists: "cuir:files:exists",
  list: "cuir:files:list",
} as const;

export type FileChannel = keyof typeof FILE_CHANNELS;
