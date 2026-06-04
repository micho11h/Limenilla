"use client";

import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { BarChart2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import type { ProductStat } from "../services";

const BAR_COLORS = [
  "#f59e0b", "#f97316", "#10b981",
  "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6",
];

interface Props { products: ProductStat[]; }

function CustomTooltip({ active, payload, label }: {
  active?: boolean; payload?: Array<{ value: number; dataKey: string }>; label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-lg text-xs space-y-1">
      <p className="font-semibold">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} className="text-muted-foreground">
          {p.dataKey === "revenue" ? `SAR ${p.value.toLocaleString()}` : `${p.value} units`}
        </p>
      ))}
    </div>
  );
}

export function ProductChart({ products }: Props) {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<"units" | "revenue">("revenue");
  useEffect(() => setMounted(true), []);

  const display = products.slice(0, 7).map(p => ({
    name: p.name.length > 14 ? p.name.slice(0, 13) + "…" : p.name,
    revenue: Math.round(p.revenue),
    units: p.unitsSold,
  }));

  return (
    <div className="rounded-xl border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-950/30">
            <BarChart2 className="h-4 w-4 text-violet-600" />
          </span>
          <h3 className="text-sm font-semibold">{t("analytics.productChart")}</h3>
        </div>
        <div className="inline-flex rounded-lg border bg-muted/50 p-0.5">
          {(["revenue", "units"] as const).map(m => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-all ${mode === m ? "bg-card shadow text-foreground" : "text-muted-foreground"}`}
            >
              {m === "revenue" ? t("analytics.byRevenue") : t("analytics.byUnits")}
            </button>
          ))}
        </div>
      </div>

      {mounted ? (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={display} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }} />
            <Bar dataKey={mode} radius={[4, 4, 0, 0]} maxBarSize={40}>
              {display.map((_, i) => (
                <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-[220px] animate-pulse rounded-lg bg-muted" />
      )}
    </div>
  );
}
