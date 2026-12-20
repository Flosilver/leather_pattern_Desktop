import { describe, expect, it } from "vitest";
import { SCHEMA_VERSION, mm } from "./index.js";

describe("domain", () => {
  it("expose la version du schéma de projet", () => {
    expect(SCHEMA_VERSION).toBe(1);
  });

  it("accepte une longueur finie en millimètres", () => {
    expect(mm(2.5)).toBe(2.5);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY])("refuse la longueur %s", (value) => {
    expect(() => mm(value)).toThrow(RangeError);
  });
});
