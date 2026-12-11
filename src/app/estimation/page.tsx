import type { Metadata } from "next";
import { EstimationClient } from "./EstimationClient";

export const metadata: Metadata = {
  title: "Estimation en 30 secondes - Les Clefs de l'Immo",
  description:
    "Estimez la valeur de votre bien à partir des ventes réelles autour de chez vous (données publiques DVF).",
};

export default function EstimationPage() {
  return <EstimationClient />;
}
