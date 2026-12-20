import { join, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { contentTypeOf, isAppProtocolUrl, resolveAppFile } from "./app-url.js";

const root = resolve("/opt/cuir/renderer");

describe("resolveAppFile", () => {
  it("sert les fichiers du dossier de l'interface", () => {
    expect(resolveAppFile(root, "app://cuir/index.html")).toBe(join(root, "index.html"));
    expect(resolveAppFile(root, "app://cuir/")).toBe(join(root, "index.html"));
    expect(resolveAppFile(root, "app://cuir/assets/index-abc.js?v=1#x")).toBe(
      join(root, "assets", "index-abc.js"),
    );
  });

  it("ramène les « .. » de l'adresse à l'intérieur du dossier", () => {
    // L'analyse d'URL supprime déjà « .. » et « %2e%2e » : on reste dans le dossier.
    expect(resolveAppFile(root, "app://cuir/../main/index.js")).toBe(
      join(root, "main", "index.js"),
    );
    expect(resolveAppFile(root, "app://cuir/%2e%2e/main/index.js")).toBe(
      join(root, "main", "index.js"),
    );
  });

  it.each([
    ["app://cuir/..%2fmain%2findex.js", "séparateur encodé"],
    ["app://cuir/..%5cmain%5cindex.js", "antislash encodé"],
    ["app://cuir/index.html%00.png", "octet nul"],
    ["app://autre/index.html", "autre hôte"],
    ["file:///opt/cuir/renderer/index.html", "autre protocole"],
    ["app://cuir/%E0%A4%A", "encodage invalide"],
  ])("refuse %s (%s)", (url) => {
    expect(resolveAppFile(root, url)).toBeUndefined();
  });
});

describe("isAppProtocolUrl", () => {
  it("reconnaît seulement l'origine de l'application", () => {
    expect(isAppProtocolUrl("app://cuir/index.html")).toBe(true);
    expect(isAppProtocolUrl("app://cuir.evil/index.html")).toBe(false);
    expect(isAppProtocolUrl("file:///C:/index.html")).toBe(false);
  });
});

describe("contentTypeOf", () => {
  it("connaît les types de l'interface et refuse le reste", () => {
    expect(contentTypeOf("a/index.html")).toBe("text/html; charset=utf-8");
    expect(contentTypeOf("a/b.JS")).toBe("text/javascript; charset=utf-8");
    expect(contentTypeOf("a/b.exe")).toBeUndefined();
  });
});
