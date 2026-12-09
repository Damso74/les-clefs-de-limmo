import { describe, expect, it, vi } from "vitest";
import type { Document, EntityScope } from "@/domain/types";
import { documentMockRepo } from "./document.mock.repo";

vi.mock("@/lib/mock/data", () => {
  const base = {
    type: "Autre" as const,
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-01-15T10:00:00Z",
  };
  return {
    documents: [
      { ...base, id: "D-FICTIF-03", scope: "UNIT", relatedId: "REF-FICTIVE-01", received: false },
      { ...base, id: "D-FICTIF-01", scope: "LEASE", relatedId: "REF-FICTIVE-01" },
      { ...base, id: "D-FICTIF-05", scope: "UNIT", relatedId: "REF-FICTIVE-02" },
      { ...base, id: "D-FICTIF-02", scope: "UNIT", relatedId: "REF-FICTIVE-01", received: true },
      { ...base, id: "D-FICTIF-04", scope: "UNIT", relatedId: "REF-FICTIVE-01-suite" },
    ] satisfies Document[],
  };
});

describe("documentMockRepo — recherches en lecture", () => {
  it("liste les documents dans leur ordre initial", async () => {
    expect((await documentMockRepo.list()).map(({ id }) => id)).toEqual([
      "D-FICTIF-03", "D-FICTIF-01", "D-FICTIF-05", "D-FICTIF-02", "D-FICTIF-04",
    ]);
  });

  it("retrouve un document par son identifiant exact", async () => {
    const document = await documentMockRepo.getById("D-FICTIF-02");
    expect(document?.id).toBe("D-FICTIF-02");
    expect(document?.received).toBe(true);
  });

  it.each(["", "D-FICTIF", "D-FICTIF-99"])("renvoie null pour l'identifiant absent %j", async (id) => {
    expect(await documentMockRepo.getById(id)).toBeNull();
  });

  it("combine le périmètre et la référence exacte sans filtrer sur la réception", async () => {
    expect((await documentMockRepo.getByScope("UNIT", "REF-FICTIVE-01")).map(({ id }) => id)).toEqual([
      "D-FICTIF-03", "D-FICTIF-02",
    ]);
  });

  it("sépare deux périmètres qui partagent la même référence", async () => {
    expect((await documentMockRepo.getByScope("LEASE", "REF-FICTIVE-01")).map(({ id }) => id)).toEqual([
      "D-FICTIF-01",
    ]);
  });

  it("sépare deux références du même périmètre", async () => {
    expect((await documentMockRepo.getByScope("UNIT", "REF-FICTIVE-02")).map(({ id }) => id)).toEqual([
      "D-FICTIF-05",
    ]);
  });

  it.each<[EntityScope, string]>([
    ["TENANT", "REF-FICTIVE-01"],
    ["LEASE", "REF-FICTIVE-02"],
    ["UNIT", "REF-FICTIVE-99"],
    ["UNIT", ""],
  ])("renvoie une liste vide pour le couple absent %s / %j", async (scope, relatedId) => {
    expect(await documentMockRepo.getByScope(scope, relatedId)).toHaveLength(0);
  });

  it("préserve la liste complète après les filtres", async () => {
    await documentMockRepo.getByScope("LEASE", "REF-FICTIVE-01");
    expect((await documentMockRepo.list()).map(({ id }) => id)).toEqual([
      "D-FICTIF-03", "D-FICTIF-01", "D-FICTIF-05", "D-FICTIF-02", "D-FICTIF-04",
    ]);
  });
});
