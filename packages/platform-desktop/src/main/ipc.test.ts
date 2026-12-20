import { FileStoreError, type FileStore } from "@cuir/persistence";
import { describe, expect, it } from "vitest";

import { FILE_CHANNELS } from "../shared/channels.js";
import { registerFileHandlers, type IpcRegistrar } from "./ipc.js";

type Listener = Parameters<IpcRegistrar["handle"]>[1];

function setup(store: Partial<FileStore>) {
  const listeners = new Map<string, Listener>();
  const ipc: IpcRegistrar = { handle: (channel, listener) => listeners.set(channel, listener) };
  registerFileHandlers(ipc, store as FileStore, (url) => url.startsWith("app://"));
  const call = (channel: string, url: string, ...args: unknown[]) => {
    const listener = listeners.get(channel);
    if (!listener) throw new Error(`canal absent : ${channel}`);
    return listener({ senderFrame: { url } }, ...args);
  };
  return { listeners, call };
}

describe("registerFileHandlers", () => {
  it("enregistre un gestionnaire par canal", () => {
    const { listeners } = setup({});
    expect([...listeners.keys()].sort()).toEqual(Object.values(FILE_CHANNELS).sort());
  });

  it("transmet un appel valide au FileStore", async () => {
    const { call } = setup({ readText: (path) => Promise.resolve(`contenu de ${path}`) });
    await expect(call(FILE_CHANNELS.readText, "app://index.html", "a.txt")).resolves.toEqual({
      ok: true,
      value: "contenu de a.txt",
    });
  });

  it("refuse une demande venue d'une autre origine", async () => {
    const { call } = setup({ readText: () => Promise.resolve("secret") });
    await expect(
      call(FILE_CHANNELS.readText, "https://exemple.com", "a.txt"),
    ).resolves.toMatchObject({ ok: false, code: "FORBIDDEN" });
  });

  it("refuse des arguments mal formés", async () => {
    const { call } = setup({ writeTextAtomic: () => Promise.resolve() });
    await expect(
      call(FILE_CHANNELS.writeTextAtomic, "app://index.html", "a.txt", 42),
    ).resolves.toMatchObject({ ok: false, code: "INVALID_ARGUMENTS" });
  });

  it("transforme une FileStoreError en réponse avec son code", async () => {
    const { call } = setup({
      readText: () => Promise.reject(new FileStoreError("NOT_FOUND", "Introuvable")),
    });
    await expect(call(FILE_CHANNELS.readText, "app://index.html", "a.txt")).resolves.toEqual({
      ok: false,
      code: "NOT_FOUND",
      message: "Introuvable",
    });
  });
});
