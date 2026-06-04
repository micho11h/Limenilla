"use client";

import { Users, Crown } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import type { EmployeeStat } from "../services";

function initials(name: string): string {
  return name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

const AVATAR_COLORS = [
  "bg-amber-100 text-amber-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
  "bg-emerald-100 text-emerald-700",
  "bg-pink-100 text-pink-700",
];

interface Props { employees: EmployeeStat[]; }

export function EmployeePerformance({ employees }: Props) {
  const { t } = useLanguage();
  const maxRevenue = employees[0]?.revenue ?? 1;

  return (
    <div className="rounded-xl border bg-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/30">
          <Users className="h-4 w-4 text-blue-600" />
        </span>
        <h3 className="text-sm font-semibold">{t("analytics.employeePerf")}</h3>
      </div>

      {employees.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">{t("analytics.noData")}</p>
      ) : (
        <div className="space-y-3">
          {employees.slice(0, 5).map((emp, i) => (
            <div key={emp.name} className="flex items-center gap-3">
              {/* Avatar */}
              <div className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                {initials(emp.name)}
                {i === 0 && (
                  <Crown className="absolute -top-1 -end-1 h-3 w-3 text-yellow-500" />
                )}
              </div>

              {/* Bar + info */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium truncate">{emp.name}</p>
                  <p className="text-xs font-semibold shrink-0 ms-2">
                    SAR {emp.revenue.toLocaleString("en", { maximumFractionDigits: 0 })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-700"
                      style={{ width: `${Math.round((emp.revenue / maxRevenue) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {emp.salesCount} {t("analytics.sales")}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
