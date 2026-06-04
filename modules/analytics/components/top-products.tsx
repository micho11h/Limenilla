"use client";

import { TrendingUp, TrendingDown, Minus, Medal } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import type { ProductStat } from "../services";

const MEDAL_COLORS = ["text-yellow-500", "text-slate-400", "text-amber-700"];
const CAT_EMOJI: Record<string, string> = {
  Baklava: "🍮", Kunafa: "🫕", Chocolates: "🍫",
  Cakes: "🎂", Cookies: "🍪", Candy: "🍬", Other: "🛍️",
};

interface Props { products: ProductStat[]; }

function TrendBadge({ pct }: { pct: number }) {
  const isPos = pct > 0;
  const isNeu = pct === 0;
  const Icon  = isNeu ? Minus : isPos ? TrendingUp : TrendingDown;
  return (
    <span className={cn(
      "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold",
      isNeu ? "bg-muted text-muted-foreground" :
      isPos ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" :
              "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
    )}>
      <Icon className="h-2.5 w-2.5" />
      {isNeu ? "—" : `${Math.abs(pct)}%`}
    </span>
  );
}

export function TopProducts({ products }: Props) {
  const { t } = useLanguage();

  return (
    <div className="rounded-xl border bg-card p-5 space-y-4">
      <h3 className="text-sm font-semibold">{t("analytics.topProducts")}</h3>

      {products.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">{t("analytics.noData")}</p>
      ) : (
        <div className="space-y-2">
          {products.slice(0, 6).map((p, i) => {
            const maxRevenue = products[0]?.revenue ?? 1;
            const barWidth   = `${Math.round((p.revenue / maxRevenue) * 100)}%`;

            return (
              <div key={p.id} className="group">
                <div className="flex items-center gap-3 py-2 px-1">
                  {/* Rank */}
                  <div className="w-5 shrink-0 text-center">
                    {i < 3 ? (
                      <Medal className={cn("h-3.5 w-3.5 mx-auto", MEDAL_COLORS[i])} />
                    ) : (
                      <span className="text-xs text-muted-foreground font-medium">{i + 1}</span>
                    )}
                  </div>

                  {/* Emoji */}
                  <span className="text-base leading-none shrink-0">
                    {CAT_EMOJI[p.category] ?? "🛍️"}
                  </span>

                  {/* Name + bar */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium truncate">{p.name}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-muted-foreground">{p.unitsSold} {t("analytics.units")}</span>
                        <TrendBadge pct={p.trendPct} />
                      </div>
                    </div>
                    <div className="h-1 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-700"
                        style={{ width: barWidth }}
                      />
                    </div>
                  </div>

                  {/* Revenue */}
                  <p className="shrink-0 text-xs font-semibold w-20 text-end">
                    SAR {p.revenue.toLocaleString("en", { maximumFractionDigits: 0 })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
