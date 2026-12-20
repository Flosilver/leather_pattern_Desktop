import { describe, expect, it } from "vitest";

import { FileStoreError } from "./file-store.js";
import { parseRelativePath } from "./relative-path.js";

describe("parseRelativePath", () => {
  it("découpe un chemin relatif valide", () => {
    expect(parseRelativePath("projets/pochette.cuir")).toEqual(["projets", "pochette.cuir"]);
    expect(parseRelativePath("index.json")).toEqual(["index.json"]);
  });

  it("accepte la chaîne vide comme dossier de la bibliothèque", () => {
    expect(parseRelativePath("")).toEqual([]);
  });

  it.each([
    ["../secret.txt", "remontée"],
    ["projets/../../secret.txt", "remontée au milieu"],
    ["/etc/passwd", "chemin absolu Unix"],
    ["C:/Windows/win.ini", "lettre de lecteur"],
    ["C:\\Windows\\win.ini", "séparateur Windows"],
    ["projets//pochette", "segment vide"],
    ["./pochette", "segment point"],
    ["projets/", "barre finale"],
    ["CON", "nom réservé"],
    ["projets/nul.txt", "nom réservé avec extension"],
    ["pochette?.cuir", "caractère interdit"],
    ["pochette.", "point final"],
    ["pochette ", "espace finale"],
    ["a".repeat(201), "trop long"],
  ])("refuse « %s » (%s)", (path) => {
    expect(() => parseRelativePath(path)).toThrow(FileStoreError);
    try {
      parseRelativePath(path);
    } catch (error) {
      expect((error as FileStoreError).code).toBe("INVALID_PATH");
    }
  });
});
