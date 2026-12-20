import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { FileStoreError } from "@cuir/persistence";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { NodeFileStore } from "./node-file-store.js";

describe("NodeFileStore", () => {
  let root: string;
  let store: NodeFileStore;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "cuir-files-"));
    store = new NodeFileStore(root);
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("écrit puis relit un fichier, en créant les dossiers manquants", async () => {
    await store.writeTextAtomic("projets/pochette.json", '{"nom":"Pochette à rabat"}');
    expect(await store.readText("projets/pochette.json")).toBe('{"nom":"Pochette à rabat"}');
    expect(await readFile(join(root, "projets", "pochette.json"), "utf8")).toBe(
      '{"nom":"Pochette à rabat"}',
    );
  });

  it("remplace un fichier existant sans laisser de fichier temporaire", async () => {
    await store.writeTextAtomic("index.json", "v1");
    await store.writeTextAtomic("index.json", "v2");
    expect(await store.readText("index.json")).toBe("v2");
    expect(await readdir(root)).toEqual(["index.json"]);
  });

  it("supprime le fichier temporaire si le remplacement échoue", async () => {
    // La cible est un dossier non vide : le remplacement final échoue forcément.
    await store.writeTextAtomic("cible/interne.txt", "x");
    await expect(store.writeTextAtomic("cible", "nouveau")).rejects.toThrow(FileStoreError);
    expect(await readdir(root)).toEqual(["cible"]);
  });

  it("indique si un élément existe", async () => {
    expect(await store.exists("absent.txt")).toBe(false);
    await store.writeTextAtomic("present.txt", "");
    expect(await store.exists("present.txt")).toBe(true);
    expect(await store.exists("")).toBe(true);
  });

  it("liste un dossier trié, sans les fichiers temporaires", async () => {
    await store.writeTextAtomic("b.json", "");
    await store.writeTextAtomic("a.json", "");
    await writeFile(join(root, "c.json.abc123.tmp"), "reste d'une coupure");
    expect(await store.list("")).toEqual(["a.json", "b.json"]);
  });

  it("signale un fichier absent avec le code NOT_FOUND", async () => {
    await expect(store.readText("absent.txt")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(store.list("absent")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuse de sortir du dossier de la bibliothèque", async () => {
    await expect(store.readText("../secret.txt")).rejects.toMatchObject({ code: "INVALID_PATH" });
    await expect(store.writeTextAtomic("/tmp/x.txt", "x")).rejects.toMatchObject({
      code: "INVALID_PATH",
    });
    await expect(store.writeTextAtomic("", "x")).rejects.toMatchObject({ code: "INVALID_PATH" });
  });
});
