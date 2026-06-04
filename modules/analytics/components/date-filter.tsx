"use client";

import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import type { DateRange } from "../services";

const OPTIONS: DateRange[] = ["today", "7d", "30d", "90d"];

interface Props { value: DateRange; onChange: (v: DateRange) => void; }

export function DateFilter({ value, onChange }: Props) {
  const { t } = useLanguage();

  const labels: Record<DateRange, string> = {
    today: t("analytics.filterToday"),
    "7d":  t("analytics.filter7d"),
    "30d": t("analytics.filter30d"),
    "90d": t("analytics.filter90d"),
  };

  return (
    <div className="inline-flex items-center rounded-xl border bg-card p-1 gap-0.5">
      {OPTIONS.map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={cn(
            "rounded-lg px-4 py-1.5 text-xs font-semibold transition-all duration-200",
            value === opt
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          {labels[opt]}
        </button>
      ))}
    </div>
  );
}
