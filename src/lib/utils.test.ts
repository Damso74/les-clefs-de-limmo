import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("renvoie une chaîne vide sans classe active", () => {
    expect(cn()).toBe("");
    expect(cn(undefined, null, false, "")).toBe("");
  });

  it("assemble les tableaux et classes conditionnelles", () => {
    expect(cn("flex", ["gap-2", null], { hidden: false, "items-center": true }))
      .toBe("flex gap-2 items-center");
  });

  it("donne priorité à la dernière classe d'un même groupe Tailwind", () => {
    expect(cn("p-2 bg-red-500", "p-4 bg-blue-500")).toBe("p-4 bg-blue-500");
    expect(cn("p-4", "p-2")).toBe("p-2");
  });

  it("conserve une précision horizontale ajoutée après le padding général", () => {
    expect(cn("p-2", "px-4")).toBe("p-2 px-4");
    expect(cn("px-4", "p-2")).toBe("p-2");
  });

  it("résout les conflits séparément pour chaque variante", () => {
    expect(cn("p-2 md:p-4 hover:p-1", "md:p-6 hover:p-3"))
      .toBe("p-2 md:p-6 hover:p-3");
  });

  it("préserve les classes compatibles de taille et couleur du texte", () => {
    expect(cn("text-sm", "text-red-500", "font-medium"))
      .toBe("text-sm text-red-500 font-medium");
  });
});
