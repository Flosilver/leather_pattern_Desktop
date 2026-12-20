/**
 * @cuir/domain – modèle de données du patron.
 *
 * Paquet du noyau métier : TypeScript pur, sans dépendance à l'interface,
 * à Electron ni à Node (AP-01, ET-002). Le contenu réel arrive au lot 5.1.
 */

/** Version du schéma de projet (ET-060). */
export const SCHEMA_VERSION = 1;

/** Longueur en millimètres, l'unité interne du logiciel (ET-020). */
export type Millimetres = number & { readonly __unit: "mm" };

/**
 * Crée une longueur en millimètres.
 * Refuse les valeurs non finies (NaN, Infinity), qui fausseraient tous les calculs.
 */
export function mm(value: number): Millimetres {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Longueur invalide : ${String(value)} mm`);
  }
  return value as Millimetres;
}
