"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { YearTrend } from "@/domain/services/estimation.service";
import { formatMoney } from "@/lib/utils";

export function TrendChart({ data }: { data: YearTrend[] }) {
  return (
    <>
    {/* Alternative textuelle du graphique pour les lecteurs d'écran. */}
    <table className="sr-only">
      <caption>Prix médian au m² par année</caption>
      <thead>
        <tr>
          <th scope="col">Année</th>
          <th scope="col">Prix médian au m²</th>
          <th scope="col">Ventes</th>
        </tr>
      </thead>
      <tbody>
        {data.map((d) => (
          <tr key={d.year}>
            <th scope="row">{d.year}</th>
            <td>{formatMoney(d.medianPerM2)}</td>
            <td>{d.count}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <div className="h-[200px] w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} />
          <YAxis
            tick={{ fontSize: 12, fill: "#6b7280" }}
            tickLine={false}
            domain={["auto", "auto"]}
            tickFormatter={(v: number) => `${(v / 1000).toFixed(1)}k`}
          />
          <Tooltip
            formatter={(v: number) => [`${formatMoney(v)} / m²`, "Prix médian"]}
            labelFormatter={(y) => `Année ${y}`}
            contentStyle={{ backgroundColor: "white", border: "1px solid #e5e7eb", borderRadius: "8px" }}
          />
          <Line
            type="monotone"
            dataKey="medianPerM2"
            stroke="hsl(221.2 83.2% 53.3%)"
            strokeWidth={2}
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
    </>
  );
}
