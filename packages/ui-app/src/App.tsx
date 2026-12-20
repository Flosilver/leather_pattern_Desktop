import { useState } from "react";

import { getFileStore, isRendererIsolated } from "./platform.js";

type Check = { label: string; ok: boolean; detail?: string };

const TEST_FILE = "essais/coque.txt";

/**
 * Fenêtre provisoire du lot 4.2 : elle prouve que la coque fonctionne
 * (isolation, pont, fichiers). Les vrais écrans arrivent après les maquettes (2.1).
 */
export function App() {
  const files = getFileStore();
  const [fileCheck, setFileCheck] = useState<Check | undefined>();

  const checks: Check[] = [
    { label: "Interface isolée de Node (ET-082)", ok: isRendererIsolated() },
    { label: "Pont « window.cuir » disponible", ok: files !== undefined },
  ];

  async function testFiles() {
    if (!files) return;
    const content = `Écrit le ${new Date().toLocaleString("fr-FR")}`;
    try {
      await files.writeTextAtomic(TEST_FILE, content);
      const readBack = await files.readText(TEST_FILE);
      const listing = await files.list("essais");
      setFileCheck({
        label: "Écriture puis relecture d'un fichier",
        ok: readBack === content && listing.includes("coque.txt"),
        detail: `« ${readBack} » dans bibliotheque/${TEST_FILE}`,
      });
    } catch (error) {
      setFileCheck({
        label: "Écriture puis relecture d'un fichier",
        ok: false,
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return (
    <main className="shell">
      <header>
        <h1>Patrons cuir</h1>
        <p className="subtitle">Coque de l'application (lot 4.2) : vérifications techniques</p>
      </header>

      <ul className="checks" aria-label="Vérifications">
        {[...checks, ...(fileCheck ? [fileCheck] : [])].map((check) => (
          <li key={check.label} data-ok={check.ok}>
            <span className="mark" aria-hidden="true">
              {check.ok ? "✓" : "✗"}
            </span>
            <span>
              {check.label}
              {check.detail ? <small>{check.detail}</small> : null}
            </span>
          </li>
        ))}
      </ul>

      <button type="button" disabled={!files} onClick={() => void testFiles()}>
        Tester l'écriture d'un fichier
      </button>
    </main>
  );
}
