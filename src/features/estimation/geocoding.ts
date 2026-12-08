import { z } from "zod";
import { EstimationError, fetchPublicJson } from "./dvf";

const geocodingSchema = z.object({
  features: z.array(z.object({
    geometry: z.object({ type: z.literal("Point"), coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]) }),
    properties: z.object({ id: z.string(), label: z.string(), score: z.number().min(0).max(1) }),
  })),
});

export async function findAddresses(query: string, signal: AbortSignal) {
  // URL demandée, avec relais officiel IGN si l'ancienne API BAN cesse de répondre.
  const services = ["https://api-adresse.data.gouv.fr/search/", "https://data.geopf.fr/geocodage/search"];
  for (const service of services) {
    try {
      const url = new URL(service);
      url.search = new URLSearchParams({ q: query, limit: "5", autocomplete: "0" }).toString();
      const parsed = geocodingSchema.safeParse(await fetchPublicJson(url, signal));
      if (!parsed.success) throw new Error("Format de géocodage invalide");
      return {
        addresses: parsed.data.features.map(({ properties, geometry }) => ({
          id: properties.id,
          label: properties.label,
          score: properties.score,
          longitude: geometry.coordinates[0],
          latitude: geometry.coordinates[1],
        })),
        source: service,
      };
    } catch {
      if (signal.aborted) break;
    }
  }
  throw new EstimationError("La recherche d'adresse est indisponible. Réessayez plus tard.");
}
