import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "./siteUrl";

describe("resolveSiteUrl", () => {
  it("garde l'URL explicite telle quelle", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_APP_URL: "https://demo.example.org",
        VERCEL_URL: "projet-abc123.vercel.app",
      })
    ).toBe("https://demo.example.org");
  });

  it("préfère le domaine de production à l'URL du déploiement", () => {
    expect(
      resolveSiteUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "demo.vercel.app",
        VERCEL_URL: "projet-abc123.vercel.app",
      })
    ).toBe("https://demo.vercel.app");
  });

  it("se rabat sur l'URL du déploiement", () => {
    expect(resolveSiteUrl({ VERCEL_URL: "projet-abc123.vercel.app" })).toBe(
      "https://projet-abc123.vercel.app"
    );
  });

  it("renvoie l'URL locale sans variable", () => {
    expect(resolveSiteUrl({})).toBe("http://localhost:3000");
  });

  it("ignore une valeur vide", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_APP_URL: "  " })).toBe(
      "http://localhost:3000"
    );
  });
});
