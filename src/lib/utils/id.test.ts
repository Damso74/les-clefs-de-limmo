import { describe, expect, it } from "vitest";
import { generateId, ID_PREFIXES } from "./id";

describe("generateId", () => {
  it("commence une nouvelle série avec quatre chiffres", () => {
    expect(generateId(ID_PREFIXES.property)).toBe("P0001");
    expect(generateId(ID_PREFIXES.payment, [])).toBe("PM0001");
  });

  it("incrémente le maximum indépendamment de l'ordre des identifiants", () => {
    expect(generateId("U", ["U0042", "U0001", "U0010"])).toBe("U0043");
  });

  it("ne réutilise pas les trous de la série", () => {
    expect(generateId("T", ["T0001", "T0003"])).toBe("T0004");
  });

  it("isole les séries dont les préfixes partagent une lettre", () => {
    expect(generateId("P", ["PM9999", "P0002", "U9999"])).toBe("P0003");
    expect(generateId("PM", ["P9999", "PM0002"])).toBe("PM0003");
  });

  it("ignore les suffixes non numériques sans masquer les identifiants valides", () => {
    expect(generateId("D", ["D", "Dinvalide", "D0007", "X9999"])).toBe("D0008");
  });

  it("continue au-delà de quatre chiffres sans tronquer le numéro", () => {
    expect(generateId("L", ["L9999"])).toBe("L10000");
  });

  it("ne modifie pas la liste fournie et donne un résultat reproductible", () => {
    const ids = ["C0003", "C0001"];
    expect(generateId("C", ids)).toBe("C0004");
    expect(generateId("C", ids)).toBe("C0004");
    expect(ids).toEqual(["C0003", "C0001"]);
  });
});
