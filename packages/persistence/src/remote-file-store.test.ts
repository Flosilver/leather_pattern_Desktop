import { describe, expect, it } from "vitest";

import { FileStoreError } from "./file-store.js";
import {
  fromRemoteFileStore,
  toFileStoreResult,
  type RemoteFileStore,
} from "./remote-file-store.js";

describe("toFileStoreResult", () => {
  it("emballe une valeur", async () => {
    await expect(toFileStoreResult(() => Promise.resolve(3))).resolves.toEqual({
      ok: true,
      value: 3,
    });
  });

  it("garde le code d'une FileStoreError", async () => {
    const result = await toFileStoreResult(() =>
      Promise.reject(new FileStoreError("NOT_FOUND", "Introuvable")),
    );
    expect(result).toEqual({ ok: false, code: "NOT_FOUND", message: "Introuvable" });
  });

  it("masque le détail d'une erreur inattendue", async () => {
    const result = await toFileStoreResult(() => Promise.reject(new Error("C:\\Users\\secret")));
    expect(result).toEqual({
      ok: false,
      code: "IO",
      message: "Erreur inattendue d'accès aux fichiers.",
    });
  });
});

describe("fromRemoteFileStore", () => {
  const remote: RemoteFileStore = {
    readText: (path) =>
      Promise.resolve(
        path === "a.txt"
          ? { ok: true, value: "A" }
          : { ok: false, code: "NOT_FOUND", message: "Introuvable" },
      ),
    writeTextAtomic: () => Promise.resolve({ ok: false, code: "FORBIDDEN", message: "Refusé" }),
    exists: () => Promise.resolve({ ok: true, value: true }),
    list: () => Promise.resolve({ ok: true, value: ["a.txt"] }),
  };
  const store = fromRemoteFileStore(remote);

  it("rend la valeur d'un succès", async () => {
    await expect(store.readText("a.txt")).resolves.toBe("A");
    await expect(store.exists("a.txt")).resolves.toBe(true);
    await expect(store.list("")).resolves.toEqual(["a.txt"]);
  });

  it("relève une FileStoreError avec le code reçu", async () => {
    await expect(store.readText("b.txt")).rejects.toMatchObject({
      name: "FileStoreError",
      code: "NOT_FOUND",
    });
  });

  it("ramène un code inconnu à IO, en gardant le message", async () => {
    await expect(store.writeTextAtomic("a.txt", "x")).rejects.toMatchObject({
      code: "IO",
      message: "Refusé",
    });
  });
});
