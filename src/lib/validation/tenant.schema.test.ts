import { describe, expect, it } from "vitest";
import { tenantSchema } from "./tenant.schema";

const tenant = { lastName: "Locataire-Fictif", firstName: "Exemple-Fictif" };

describe("tenantSchema", () => {
  it("accepte les seuls nom et prénom requis", () => {
    expect(tenantSchema.parse(tenant)).toEqual(tenant);
  });

  it("conserve les renseignements facultatifs", () => {
    const complete = {
      ...tenant,
      phone: "TELEPHONE-FICTIF",
      email: "locataire@example.invalid",
      birthDate: "1990-01-01",
      notes: "Fixture entièrement fictive",
    };
    expect(tenantSchema.parse(complete)).toEqual(complete);
  });

  it.each(["lastName", "firstName"] as const)("exige le champ %s", (field) => {
    expect(tenantSchema.safeParse({ ...tenant, [field]: "" }).success).toBe(false);
    expect(tenantSchema.safeParse({ ...tenant, [field]: undefined }).success).toBe(false);
  });

  it.each([42, null, {}])("refuse un prénom non textuel : %s", (firstName) => {
    expect(tenantSchema.safeParse({ ...tenant, firstName }).success).toBe(false);
  });

  it("accepte une adresse électronique syntaxiquement valide", () => {
    expect(tenantSchema.safeParse({ ...tenant, email: "test@example.invalid" }).success).toBe(true);
  });

  it("accepte une adresse électronique absente ou vide", () => {
    expect(tenantSchema.safeParse({ ...tenant, email: undefined }).success).toBe(true);
    expect(tenantSchema.safeParse({ ...tenant, email: "" }).success).toBe(true);
  });

  it.each(["sans-arobase", "test@", "@example.invalid"])("refuse l'adresse électronique mal formée %s", (email) => {
    expect(tenantSchema.safeParse({ ...tenant, email }).success).toBe(false);
  });

  it("refuse null pour un champ facultatif textuel", () => {
    expect(tenantSchema.safeParse({ ...tenant, phone: null }).success).toBe(false);
  });
});
