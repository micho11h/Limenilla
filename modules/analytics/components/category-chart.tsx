"use client";

import { useState, useEffect } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { PieChart as PieIcon } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import type { CategoryStat } from "../services";

interface Props { data: CategoryStat[]; }

function CustomTooltip({ active, payload }: {
  active?: boolean; payload?: Array<{ name: string; value: number; payload: { color: string } }>;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-lg text-xs">
      <p className="font-semibold">{p.name}</p>
      <p style={{ color: p.payload.color }}>SAR {p.value.toLocaleString()}</p>
    </div>
  );
}

function CustomLegend({ payload }: { payload?: Array<{ value: string; color: string }> }) {
  if (!payload) return null;
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-1">
      {payload.map(p => (
        <span key={p.value} className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <span className="h-2 w-2 rounded-full shrink-0" style={{ background: p.color }} />
          {p.value}
        </span>
      ))}
    </div>
  );
}

export function CategoryChart({ data }: Props) {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!data.length) {
    return (
      <div className="rounded-xl border bg-card p-5 flex items-center justify-center h-[300px]">
        <p className="text-sm text-muted-foreground">{t("analytics.noData")}</p>
      </div>
    );
  }

  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="rounded-xl border bg-card p-5 space-y-3">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-pink-50 dark:bg-pink-950/30">
          <PieIcon className="h-4 w-4 text-pink-600" />
        </span>
        <h3 className="text-sm font-semibold">{t("analytics.categoryChart")}</h3>
      </div>

      {mounted ? (
        <>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
                dataKey="value"
                nameKey="name"
                strokeWidth={0}
              >
                {data.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend content={<CustomLegend />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Center label — total */}
          <p className="text-center text-xs text-muted-foreground -mt-2">
            {t("analytics.totalRevenue")}: <span className="font-semibold text-foreground">SAR {total.toLocaleString()}</span>
          </p>
        </>
      ) : (
        <div className="h-[200px] animate-pulse rounded-lg bg-muted" />
      )}
    </div>
  );
}
