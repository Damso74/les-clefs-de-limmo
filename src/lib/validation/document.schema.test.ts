import { describe, expect, it } from "vitest";
import { documentSchema } from "./document.schema";

const document = { scope: "TENANT", relatedId: "T-FICTIF-001", type: "CNI" };

describe("documentSchema", () => {
  it("accepte un document sans suivi facultatif", () => {
    expect(documentSchema.parse(document)).toEqual(document);
  });

  it("conserve les renseignements facultatifs, y compris les indicateurs faux", () => {
    const complete = {
      ...document,
      requested: true,
      received: false,
      verified: false,
      receivedAt: "2026-01-15",
      expiresAt: "2027-01-15",
      notes: "Fixture entièrement fictive",
    };
    expect(documentSchema.parse(complete)).toEqual(complete);
  });

  it("accepte toutes les portées d'entités déclarées", () => {
    for (const scope of ["PROPERTY", "UNIT", "TENANT", "APPLICATION", "LEASE", "PAYMENT", "MAINTENANCE", "CONTRACT"]) {
      expect(documentSchema.safeParse({ ...document, scope }).success).toBe(true);
    }
  });

  it("accepte tous les types de pièces déclarés", () => {
    for (const type of ["CNI", "Justif. domicile", "Fiches de paie", "Avis d'imposition", "RIB", "Attestation assurance", "État des lieux", "Autre"]) {
      expect(documentSchema.safeParse({ ...document, type }).success).toBe(true);
    }
  });

  it.each(["scope", "type"] as const)("refuse une valeur absente, vide ou inconnue pour %s", (field) => {
    for (const value of [undefined, "", "Inconnu"]) {
      expect(documentSchema.safeParse({ ...document, [field]: value }).success).toBe(false);
    }
  });

  it.each([undefined, "", null, 1])("exige une référence textuelle non vide : %s", (relatedId) => {
    expect(documentSchema.safeParse({ ...document, relatedId }).success).toBe(false);
  });

  it.each(["requested", "received", "verified"] as const)("accepte les booléens et refuse leur conversion pour %s", (field) => {
    for (const value of [true, false]) {
      expect(documentSchema.safeParse({ ...document, [field]: value }).success).toBe(true);
    }
    for (const value of ["true", "false", 0, 1, null]) {
      expect(documentSchema.safeParse({ ...document, [field]: value }).success).toBe(false);
    }
  });

  it.each(["receivedAt", "expiresAt", "notes"] as const)("refuse les valeurs non textuelles pour %s", (field) => {
    expect(documentSchema.safeParse({ ...document, [field]: 20260115 }).success).toBe(false);
    expect(documentSchema.safeParse({ ...document, [field]: null }).success).toBe(false);
  });

  it("retire les champs étrangers au formulaire", () => {
    expect(documentSchema.parse({ ...document, id: "D-FICTIF-IGNORÉ" })).toEqual(document);
  });
});
