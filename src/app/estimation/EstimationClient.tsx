"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Building2, Home, MapPin, TrendingDown, TrendingUp, Loader2, Info, Send } from "lucide-react";
import { cn, formatMoney, formatDate } from "@/lib/utils";
import type { EstimateResult, PropertyKind } from "@/domain/services/estimation.service";
import { TrendChart } from "./TrendChart";

interface Address {
  label: string;
  lat: number;
  lon: number;
  citycode: string;
}

interface ApiResponse {
  estimate: EstimateResult | null;
  salesFound: number;
  source: {
    name: string;
    url: string;
    updatedAt: string | null;
    yearsCovered: number[];
    failedYears: number[];
  };
}

/** Paramètres figés au moment du calcul : le résultat ne change pas si on modifie le formulaire. */
interface Shown {
  kind: PropertyKind;
  radius: number;
  surface: number;
  label: string;
  data: ApiResponse;
}

const RADII = [
  { value: 300, label: "300 m" },
  { value: 500, label: "500 m" },
  { value: 1000, label: "1 km" },
  { value: 2000, label: "2 km" },
];

const BAN_URL = "https://api-adresse.data.gouv.fr/search/";
const MIN_QUERY = 4;

const formatRadius = (r: number) => (r >= 1000 ? `${r / 1000} km` : `${r} m`);

export function EstimationClient() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Address[]>([]);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [listOpen, setListOpen] = useState(false);
  const [banStatus, setBanStatus] = useState<"idle" | "empty" | "error">("idle");
  const [address, setAddress] = useState<Address | null>(null);
  const [kind, setKind] = useState<PropertyKind>("Appartement");
  const [surface, setSurface] = useState("60");
  const [radius, setRadius] = useState(500);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  // Autocomplétion via l'API Adresse (BAN), publique et gratuite.
  useEffect(() => {
    if (address) return;
    if (query.trim().length < MIN_QUERY) {
      setSuggestions([]);
      setBanStatus("idle");
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`${BAN_URL}?q=${encodeURIComponent(query)}&limit=5&autocomplete=1`, { signal: ctrl.signal })
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json();
        })
        .then((data) => {
          const list: Address[] = (data.features ?? [])
            .filter((f: { properties: { citycode?: string } }) => f.properties.citycode)
            .map(
              (f: { geometry: { coordinates: [number, number] }; properties: { label: string; citycode: string } }) => ({
                label: f.properties.label,
                lon: f.geometry.coordinates[0],
                lat: f.geometry.coordinates[1],
                citycode: f.properties.citycode,
              })
            );
          setSuggestions(list);
          setActiveIdx(-1);
          setListOpen(true);
          setBanStatus(list.length === 0 ? "empty" : "idle");
        })
        .catch((err) => {
          if (err?.name !== "AbortError") setBanStatus("error");
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, address]);

  function choose(s: Address) {
    setAddress(s);
    setQuery(s.label);
    setSuggestions([]);
    setListOpen(false);
    setActiveIdx(-1);
  }

  function onAddressKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    const open = listOpen && suggestions.length > 0;
    if (e.key === "ArrowDown" && suggestions.length > 0) {
      e.preventDefault();
      setListOpen(true);
      setActiveIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && open) {
      e.preventDefault();
      setActiveIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter" && open && activeIdx >= 0) {
      e.preventDefault();
      choose(suggestions[activeIdx]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setListOpen(false);
    }
  }

  const surfaceNum = Number(surface);
  const surfaceValid = surface.trim() !== "" && surfaceNum >= 9 && surfaceNum <= 1000;
  const canSubmit = address !== null && surfaceValid && !loading;
  const listVisible = listOpen && suggestions.length > 0 && !address;

  async function estimate(e: React.FormEvent) {
    e.preventDefault();
    if (!address || !canSubmit) return;
    setLoading(true);
    setError(null);
    setShown(null);
    try {
      const params = new URLSearchParams({
        lat: String(address.lat),
        lon: String(address.lon),
        citycode: address.citycode,
        kind,
        radius: String(radius),
        surface: String(surfaceNum),
      });
      const res = await fetch(`/api/estimation?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Le service est momentanément indisponible.");
      setShown({ kind, radius, surface: surfaceNum, label: address.label, data });
      // Amène le focus sur le résultat (lecteurs d'écran, mobile).
      requestAnimationFrame(() => {
        resultRef.current?.focus({ preventScroll: true });
        resultRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Connexion impossible. Vérifiez votre réseau et réessayez."
          : err instanceof Error
            ? err.message
            : "Erreur inattendue."
      );
    } finally {
      setLoading(false);
    }
  }

  const est = shown?.data.estimate ?? null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-2">
          <div className="relative w-8 h-10 shrink-0">
            <Image src="/images/lesclefs-blason.png" alt="" fill className="object-contain" sizes="32px" priority />
          </div>
          <span className="font-semibold text-gray-800">Les Clefs de l&apos;Immo</span>
          <span className="ml-auto text-xs font-medium px-2 py-1 rounded bg-amber-100 text-amber-800">Prototype</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Estimez votre bien en 30 secondes</h1>
          <p className="text-gray-600 mt-1">
            À partir des ventes réelles enregistrées autour de chez vous (données publiques DVF).
          </p>
        </div>

        <form onSubmit={estimate} noValidate className="bg-white rounded-lg border p-4 sm:p-6 space-y-4">
          <div className="relative">
            <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
              Adresse du bien
            </label>
            <div className="relative">
              <MapPin aria-hidden className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="address"
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={listVisible}
                aria-controls="address-listbox"
                aria-activedescendant={listVisible && activeIdx >= 0 ? `address-opt-${activeIdx}` : undefined}
                aria-describedby="address-help"
                autoComplete="off"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setAddress(null);
                }}
                onKeyDown={onAddressKeyDown}
                onBlur={() => setListOpen(false)}
                onFocus={() => setListOpen(true)}
                placeholder="Ex. 1 rue Royale, Annecy"
                className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            {listVisible && (
              <ul
                id="address-listbox"
                role="listbox"
                aria-label="Adresses proposées"
                className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden"
              >
                {suggestions.map((s, i) => (
                  <li
                    key={`${s.label}-${s.lat}-${s.lon}`}
                    id={`address-opt-${i}`}
                    role="option"
                    aria-selected={i === activeIdx}
                    // onMouseDown : choisir avant que le blur du champ ne ferme la liste.
                    onMouseDown={(e) => {
                      e.preventDefault();
                      choose(s);
                    }}
                    className={cn("cursor-pointer px-3 py-2.5 text-sm", i === activeIdx ? "bg-primary/10" : "hover:bg-gray-50")}
                  >
                    {s.label}
                  </li>
                ))}
              </ul>
            )}
            <p id="address-help" className="text-xs mt-1 min-h-[1rem]" aria-live="polite">
              {banStatus === "error" ? (
                <span className="text-red-700">Recherche d&apos;adresse indisponible. Réessayez dans un instant.</span>
              ) : banStatus === "empty" && !address ? (
                <span className="text-gray-600">Aucune adresse trouvée. Vérifiez l&apos;orthographe ou la commune.</span>
              ) : !address && query.trim().length >= MIN_QUERY ? (
                <span className="text-gray-600">Choisissez une adresse dans la liste.</span>
              ) : null}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <fieldset>
              <legend className="block text-sm font-medium text-gray-700 mb-1">Type de bien</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["Appartement", "Maison"] as const).map((k) => {
                  const Icon = k === "Maison" ? Home : Building2;
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={kind === k}
                      aria-label={k}
                      onClick={() => setKind(k)}
                      className={cn(
                        "flex items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        kind === k ? "border-primary bg-primary/10 text-primary font-medium" : "border-gray-300 text-gray-700"
                      )}
                    >
                      <Icon aria-hidden className="w-4 h-4" />
                      {k === "Appartement" ? "Appart." : "Maison"}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div>
              <label htmlFor="surface" className="block text-sm font-medium text-gray-700 mb-1">
                Surface habitable (m²)
              </label>
              <input
                id="surface"
                type="number"
                inputMode="numeric"
                min={9}
                max={1000}
                value={surface}
                aria-invalid={!surfaceValid}
                aria-describedby="surface-help"
                onChange={(e) => setSurface(e.target.value)}
                className={cn(
                  "w-full rounded-lg border px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary/40",
                  surfaceValid ? "border-gray-300" : "border-red-400"
                )}
              />
              <p id="surface-help" className={cn("text-xs mt-1", surfaceValid ? "text-gray-500" : "text-red-700")}>
                Entre 9 et 1 000 m².
              </p>
            </div>
            <div>
              <label htmlFor="radius" className="block text-sm font-medium text-gray-700 mb-1">
                Rayon de recherche
              </label>
              <select
                id="radius"
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base bg-white focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {RADII.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            aria-busy={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-5 py-3 font-medium disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary"
          >
            {loading && <Loader2 aria-hidden className="w-4 h-4 animate-spin" />}
            {loading ? "Calcul en cours…" : "Estimer mon bien"}
          </button>
        </form>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {shown && !est && (
          <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <h2 ref={resultRef} tabIndex={-1} className="font-semibold focus:outline-none">
              Pas assez de ventes comparables
            </h2>
            <p className="mt-1">
              {shown.data.salesFound === 0
                ? "Aucune vente"
                : `Seulement ${shown.data.salesFound} vente${shown.data.salesFound > 1 ? "s" : ""}`}{" "}
              de {shown.kind === "Maison" ? "maisons" : "appartements"} à moins de {formatRadius(shown.radius)} : il en
              faut au moins 5.{" "}
              {shown.radius < 2000
                ? "Essayez un rayon plus large."
                : "Essayez l'autre type de bien, ou demandez l'avis d'un conseiller ci-dessous."}
            </p>
          </div>
        )}

        {shown && est && (
          <section aria-labelledby="result-title" className="bg-white rounded-lg border p-4 sm:p-6 space-y-5">
            <div>
              <h2 id="result-title" ref={resultRef} tabIndex={-1} className="text-sm text-gray-600 focus:outline-none">
                Estimation pour {shown.kind === "Maison" ? "une maison" : "un appartement"} de {shown.surface} m²
                <span className="block text-gray-500 truncate">{shown.label}</span>
              </h2>
              <p className="text-3xl font-bold text-gray-900 mt-1">{formatMoney(est.totalMedian)}</p>
              <p className="text-gray-700">
                Fourchette : {formatMoney(est.totalLow)} à {formatMoney(est.totalHigh)}
              </p>
            </div>

            <dl className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Bas (Q1)", v: est.q1PerM2 },
                { label: "Médian", v: est.medianPerM2 },
                { label: "Haut (Q3)", v: est.q3PerM2 },
              ].map((x) => (
                <div key={x.label} className="rounded-lg bg-gray-50 p-2 sm:p-3">
                  <dt className="text-xs text-gray-600">{x.label}</dt>
                  <dd className="font-semibold text-gray-900 text-sm sm:text-base">
                    {formatMoney(x.v)}
                    <span className="block text-xs font-normal text-gray-600">par m²</span>
                  </dd>
                </div>
              ))}
            </dl>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mb-2">
                <h3 className="font-semibold text-gray-900">Tendance du prix médian au m²</h3>
                {est.trendPct !== null && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-sm font-medium",
                      est.trendPct >= 0 ? "text-green-700" : "text-red-700"
                    )}
                  >
                    {est.trendPct >= 0 ? (
                      <TrendingUp aria-hidden className="w-4 h-4" />
                    ) : (
                      <TrendingDown aria-hidden className="w-4 h-4" />
                    )}
                    {est.trendPct > 0 ? "+" : ""}
                    {est.trendPct.toLocaleString("fr-FR")} % depuis {est.trend[0].year}
                  </span>
                )}
              </div>
              {est.trend.length >= 2 ? (
                <TrendChart data={est.trend} />
              ) : (
                <p className="text-sm text-gray-600">Trop peu de ventes par année pour tracer une tendance.</p>
              )}
            </div>

            <div className="flex gap-2 text-xs text-gray-600 border-t pt-4">
              <Info aria-hidden className="w-4 h-4 shrink-0" />
              <p>
                Calcul sur <strong>{est.salesUsed} ventes</strong> de{" "}
                {shown.kind === "Maison" ? "maisons" : "appartements"} à moins de {formatRadius(shown.radius)}
                {est.outliersRemoved > 0 && ` (${est.outliersRemoved} valeurs atypiques écartées)`}, années{" "}
                {shown.data.source.yearsCovered[0]} à{" "}
                {shown.data.source.yearsCovered[shown.data.source.yearsCovered.length - 1]}, dans la commune de
                l&apos;adresse.
                {shown.data.source.failedYears.length > 0 &&
                  ` Années indisponibles : ${shown.data.source.failedYears.join(", ")}.`}{" "}
                Source :{" "}
                <a href={shown.data.source.url} target="_blank" rel="noopener noreferrer" className="underline">
                  {shown.data.source.name}
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>
                {shown.data.source.updatedAt && `, mise à jour du ${formatDate(shown.data.source.updatedAt)}`}.
                Fourchette = quartiles des prix au m². Indication non contractuelle, sans visite du bien.
              </p>
            </div>
          </section>
        )}

        <LeadForm />
      </main>
    </div>
  );
}

/** Appel à l'action : affiché seulement, aucun envoi ni stockage (prototype). */
function LeadForm() {
  const [submitted, setSubmitted] = useState(false);
  const field =
    "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary/40";
  return (
    <section aria-labelledby="lead-title" className="bg-primary/5 border border-primary/20 rounded-lg p-4 sm:p-6">
      <h2 id="lead-title" className="text-lg font-semibold text-gray-900">
        Affinez avec un expert local
      </h2>
      <p className="text-sm text-gray-600 mt-1">
        Une estimation précise tient compte de l&apos;étage, de l&apos;état, de la vue… Un conseiller Les Clefs de
        l&apos;Immo vous rappelle gratuitement.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4"
      >
        <div>
          <label htmlFor="lead-name" className="block text-sm font-medium text-gray-700 mb-1">
            Nom
          </label>
          <input id="lead-name" autoComplete="name" className={field} />
        </div>
        <div>
          <label htmlFor="lead-phone" className="block text-sm font-medium text-gray-700 mb-1">
            Téléphone
          </label>
          <input id="lead-phone" type="tel" autoComplete="tel" className={field} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lead-email" className="block text-sm font-medium text-gray-700 mb-1">
            E-mail
          </label>
          <input id="lead-email" type="email" autoComplete="email" className={field} />
        </div>
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-5 py-3 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary"
        >
          <Send aria-hidden className="w-4 h-4" />
          Être rappelé
        </button>
      </form>
      <p className="text-xs text-gray-600 mt-2">Prototype : ce formulaire n&apos;envoie ni n&apos;enregistre rien.</p>
      {submitted && (
        <p role="status" className="mt-3 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
          Prototype : formulaire non branché. Rien n&apos;a été envoyé ni enregistré.
        </p>
      )}
    </section>
  );
}
