/**
 * Adresses de l'interface servie par le protocole `app://` (ET-107).
 *
 * L'interface n'est pas chargée en `file://`, qui donnerait à la page un accès en
 * lecture à tout le disque en cas de faille : elle est servie par un protocole
 * propre à l'application, qui ne connaît que le dossier compilé de l'interface.
 */
import { extname, resolve, sep } from "node:path";

export const APP_SCHEME = "app";
export const APP_HOST = "cuir";
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
export const APP_ENTRY_URL = `${APP_ORIGIN}/index.html`;

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
};

/** Vrai si l'adresse désigne l'interface de l'application. */
export function isAppProtocolUrl(url: string): boolean {
  return url.startsWith(`${APP_ORIGIN}/`);
}

/**
 * Traduit une adresse `app://cuir/…` en fichier du dossier de l'interface.
 * Renvoie `undefined` pour tout ce qui sortirait de ce dossier ou viserait un autre hôte.
 */
export function resolveAppFile(rendererDir: string, url: string): string | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== `${APP_SCHEME}:` || parsed.host !== APP_HOST) {
    return undefined;
  }
  let pathname: string;
  try {
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    return undefined;
  }
  if (pathname.includes("\0") || pathname.includes("\\")) {
    return undefined;
  }
  const root = resolve(rendererDir);
  const file = resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
  return file.startsWith(root + sep) ? file : undefined;
}

/** Type MIME d'un fichier de l'interface ; les extensions inconnues ne sont pas servies. */
export function contentTypeOf(file: string): string | undefined {
  return CONTENT_TYPES[extname(file).toLowerCase()];
}
