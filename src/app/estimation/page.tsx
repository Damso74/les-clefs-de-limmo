import type { Metadata } from "next";
import EstimationClient from "./EstimationClient";

export const metadata: Metadata = {
  title: "Estimation en 30 secondes | Les Clefs de l’Immo",
  description:
    "Un premier repère de prix au m² à partir des ventes DVF dans un rayon de 500 mètres. Prototype open data.",
  robots: { index: false, follow: false },
};

export default function EstimationPage() {
  return <EstimationClient />;
}
