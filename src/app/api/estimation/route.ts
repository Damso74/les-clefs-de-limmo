import { NextResponse } from "next/server";
import { summarizeSales } from "@/features/estimation/calculations";
import { DVF_RESOURCES, DVF_SOURCE, EstimationError, loadNearbySales } from "@/features/estimation/dvf";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const rawLat = params.get("lat");
  const rawLon = params.get("lon");
  const latitude = Number(rawLat);
  const longitude = Number(rawLon);
  // Les territoires français couverts par la BAN tiennent dans ces bornes (hors pôles).
  if (!rawLat?.trim() || !rawLon?.trim() || !Number.isFinite(latitude) || Math.abs(latitude) > 85 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    return NextResponse.json({ error: "Coordonnées invalides." }, { status: 400 });
  }
  try {
    const center = { latitude, longitude };
    const { sales, excludedMutations } = await loadNearbySales(center, AbortSignal.timeout(25_000));
    const years = DVF_RESOURCES.map(({ year }) => year);
    return NextResponse.json({
      estimates: summarizeSales(sales, center, years),
      years,
      radiusMeters: 500,
      excludedMutations,
      source: DVF_SOURCE,
      retrievedAt: new Date().toISOString(),
    }, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof EstimationError ? error.message : "La recherche DVF n'a pas abouti dans le délai imparti ou le service est indisponible. Réessayez plus tard.",
    }, { status: error instanceof EstimationError ? error.status : 503 });
  }
}
