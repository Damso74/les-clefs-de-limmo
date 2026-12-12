import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDashboardData } from "@/domain/services/dashboard.service";
import type { Alert } from "@/domain/types";
import { DashboardClient } from "./DashboardClient";

vi.mock("@/components/ui/PeriodSelector", () => ({ PeriodSelector: () => null }));
vi.mock("@/components/charts/FinanceChart", () => ({ FinanceChart: () => null }));

afterEach(() => vi.unstubAllGlobals());

describe("Liste des alertes du tableau de bord", () => {
  it.each([0, 5, 6, 24])("rend les %i alertes dans l'ordre fourni par le service", (count) => {
    // Vitest utilise ici la transformation JSX classique, sans le compilateur Next.
    vi.stubGlobal("React", React);
    const alerts = Array.from({ length: count }, (_, index): Alert => ({
      id: String(index),
      title: `Échéance n°${index + 1}`,
      type: "payment_late",
      severity: index < 5 ? "critical" : "warning",
      description: "Échéance dépassée",
      link: "/payments",
    }));
    const props = getDashboardData([], [], [], [], [], "2026-02");
    const html = renderToStaticMarkup(React.createElement(DashboardClient, { ...props, alerts }));
    expect(html).toContain('id="alertes"');
    expect(html.includes("Aucune alerte")).toBe(count === 0);
    expect(html.match(/Échéance n°\d+/g) ?? []).toEqual(alerts.map((a) => a.title));
  });
});
