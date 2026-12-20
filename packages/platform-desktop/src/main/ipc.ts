/**
 * Branche les canaux IPC des fichiers sur un `FileStore` (ET-082, ADR-009).
 */
import { toFileStoreResult, type FileStore, type FileStoreResult } from "@cuir/persistence";
import { z } from "zod";

import { FILE_CHANNELS, type FileChannel } from "../shared/channels.js";

const path = z.string().max(200);
// 50 Mo : bien au-delà d'un projet réel, mais borne la mémoire en cas d'abus.
const content = z.string().max(50 * 1024 * 1024);

/**
 * Schéma des arguments de chaque canal. Les arguments venus de l'interface sont
 * toujours revalidés ici : le processus principal ne fait pas confiance au rendu.
 */
const ARGUMENTS = {
  readText: z.tuple([path]),
  writeTextAtomic: z.tuple([path, content]),
  exists: z.tuple([path]),
  list: z.tuple([path]),
} satisfies Record<FileChannel, z.ZodType>;

/** Ce dont les gestionnaires ont besoin d'`ipcMain`, pour pouvoir les tester sans Electron. */
export interface IpcRegistrar {
  handle(
    channel: string,
    listener: (event: { senderFrame: { url: string } | null }, ...args: unknown[]) => unknown,
  ): void;
}

/**
 * Enregistre un gestionnaire par canal. Chaque appel vérifie :
 * 1. que la demande vient bien de l'interface de l'application (`isTrustedSender`) ;
 * 2. que les arguments respectent le schéma du canal.
 * Il répond toujours par un `FileStoreResult`, jamais par une exception.
 */
export function registerFileHandlers(
  ipc: IpcRegistrar,
  store: FileStore,
  isTrustedSender: (url: string) => boolean,
): void {
  const handlers: Record<FileChannel, (args: unknown[]) => Promise<unknown> | undefined> = {
    readText: (args) => run(ARGUMENTS.readText, args, (p) => store.readText(p)),
    writeTextAtomic: (args) =>
      run(ARGUMENTS.writeTextAtomic, args, (p, c) => store.writeTextAtomic(p, c)),
    exists: (args) => run(ARGUMENTS.exists, args, (p) => store.exists(p)),
    list: (args) => run(ARGUMENTS.list, args, (p) => store.list(p)),
  };

  for (const channel of Object.keys(FILE_CHANNELS) as FileChannel[]) {
    const name = FILE_CHANNELS[channel];

    ipc.handle(name, async (event, ...args): Promise<FileStoreResult<unknown>> => {
      const url = event.senderFrame?.url ?? "";
      if (!isTrustedSender(url)) {
        return { ok: false, code: "FORBIDDEN", message: "Demande refusée : origine inconnue." };
      }
      const call = handlers[channel](args);
      if (call === undefined) {
        return {
          ok: false,
          code: "INVALID_ARGUMENTS",
          message: `Arguments invalides pour ${name}.`,
        };
      }
      return toFileStoreResult(() => call);
    });
  }
}

/** Valide les arguments puis lance l'opération ; `undefined` si les arguments sont invalides. */
function run<A extends unknown[], R>(
  schema: z.ZodType<A>,
  args: unknown[],
  operation: (...valid: A) => Promise<R>,
): Promise<R> | undefined {
  const parsed = schema.safeParse(args);
  return parsed.success ? operation(...parsed.data) : undefined;
}
