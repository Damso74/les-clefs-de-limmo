import { NextResponse } from "next/server";
import { findAddresses } from "@/features/estimation/geocoding";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 5 || query.length > 200) {
    return NextResponse.json({ error: "Saisissez une adresse de 5 à 200 caractères." }, { status: 400 });
  }
  try {
    const result = await findAddresses(query, AbortSignal.timeout(18_000));
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  } catch {
    return NextResponse.json({ error: "La recherche d'adresse est indisponible. Réessayez plus tard." }, { status: 503 });
  }
}
