import type { MetadataRoute } from "next";

// Application de démonstration (données fictives) : rien à indexer.
// Retirer cette règle et l'en-tête X-Robots-Tag de vercel.json le jour où une
// page publique (vitrine, estimation) doit être référencée.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  };
}
