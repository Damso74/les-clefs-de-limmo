import { NextResponse, type NextRequest } from "next/server";
import {
  computeEstimate,
  departmentOf,
  DVF_NOT_COVERED,
  parseDvfCsv,
  parseEstimateQuery,
  selectSales,
  type Sale,
} from "@/domain/services/estimation.service";

/**
 * GET /api/estimation?lat=&lon=&citycode=&kind=Appartement|Maison&radius=&surface=
 *
 * Source : DVF géolocalisées (Etalab, data.gouv.fr), fichiers CSV publics par
 * commune et par année. Aucune clé, aucun secret. Ne renvoie que des agrégats :
 * aucune transaction individuelle n'est exposée.
 */

const DVF_BASE = "https://files.data.gouv.fr/geo-dvf/latest/csv";
const YEARS_BACK = 5;

interface YearData {
  sales: Sale[];
  lastModified: string | null;
}

// Petit cache mémoire (par instance) pour éviter de retélécharger les CSV.
const memo = new Map<string, Promise<YearData | null>>();
const MEMO_MAX = 40;

function loadYear(citycode: string, year: number): Promise<YearData | null> {
  const key = `${citycode}-${year}`;
  const cached = memo.get(key);
  if (cached) return cached;
  const url = `${DVF_BASE}/${year}/communes/${departmentOf(citycode)}/${citycode}.csv`;
  const p = fetch(url, { next: { revalidate: 60 * 60 * 24 } })
    .then(async (res) => {
      // 404 : année pas encore publiée, ou commune sans vente cette année-là.
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`DVF ${year} : HTTP ${res.status}`);
      return {
        sales: parseDvfCsv(await res.text()),
        lastModified: res.headers.get("last-modified"),
      };
    })
    .catch((err) => {
      memo.delete(key);
      throw err;
    });
  if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value as string);
  memo.set(key, p);
  return p;
}

export async function GET(req: NextRequest) {
  const input = parseEstimateQuery((name) => req.nextUrl.searchParams.get(name));
  if (!input) {
    return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
  }

  if (DVF_NOT_COVERED.includes(departmentOf(input.citycode))) {
    return NextResponse.json(
      {
        error:
          "Les données publiques DVF ne couvrent pas ce département (Alsace-Moselle, Mayotte). Contactez-nous pour une estimation.",
      },
      { status: 422 }
    );
  }

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: YEARS_BACK + 1 }, (_, i) => currentYear - YEARS_BACK + i);
  const settled = await Promise.allSettled(years.map((y) => loadYear(input.citycode, y)));

  const failedYears: number[] = [];
  const loaded: ({ year: number } & YearData)[] = [];
  settled.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error("API estimation:", r.reason);
      failedYears.push(years[i]);
    } else if (r.value) {
      loaded.push({ year: years[i], ...r.value });
    }
  });
  const kept = loaded.slice(-YEARS_BACK);

  if (kept.length === 0) {
    return failedYears.length > 0
      ? NextResponse.json({ error: "Données DVF momentanément indisponibles. Réessayez dans un instant." }, { status: 502 })
      : NextResponse.json({ error: "Aucune vente publiée pour cette commune dans DVF." }, { status: 404 });
  }

  const sales = kept.flatMap((d) => d.sales);
  const estimate = computeEstimate(sales, input);
  const lastModified = kept
    .map((d) => (d.lastModified ? new Date(d.lastModified).getTime() : 0))
    .reduce((a, b) => Math.max(a, b), 0);

  return NextResponse.json({
    estimate,
    /** Ventes comparables trouvées avant filtrage (utile quand l'estimation est refusée). */
    salesFound: selectSales(sales, input).length,
    source: {
      name: "Demandes de valeurs foncières (DVF) géolocalisées — DGFiP / Etalab, data.gouv.fr",
      url: "https://www.data.gouv.fr/fr/datasets/demandes-de-valeurs-foncieres-geolocalisees/",
      updatedAt: lastModified ? new Date(lastModified).toISOString() : null,
      yearsCovered: kept.map((d) => d.year),
      // Années passées en erreur réseau (hors année en cours non publiée).
      failedYears: failedYears.filter((y) => y < currentYear),
    },
  });
}
