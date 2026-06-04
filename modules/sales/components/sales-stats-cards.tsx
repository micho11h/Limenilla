"use client";

import { ShoppingCart, DollarSign, Star, AlertTriangle } from "lucide-react";
import { StatsCard } from "@/components/common/stats-card";
import { useLanguage } from "@/lib/i18n/context";
import type { SalesStats } from "../types";

interface Props {
  stats: SalesStats;
}

export function SalesStatsCards({ stats }: Props) {
  const { t, locale } = useLanguage();

  const fmt = (n: number) =>
    new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-US", {
      style: "currency",
      currency: "SAR",
      maximumFractionDigits: 0,
    }).format(n);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatsCard
        title={t("sales.todaySales")}
        value={stats.todaySalesCount}
        description={t("sales.todaySalesDescription")}
        icon={ShoppingCart}
        iconBg="bg-blue-100 dark:bg-blue-950/40"
        iconColor="text-blue-600 dark:text-blue-400"
      />
      <StatsCard
        title={t("sales.todayRevenue")}
        value={fmt(stats.todayRevenue)}
        description={t("sales.totalRevenue") + ": " + fmt(stats.totalRevenue)}
        icon={DollarSign}
        iconBg="bg-emerald-100 dark:bg-emerald-950/40"
        iconColor="text-emerald-600 dark:text-emerald-400"
      />
      <StatsCard
        title={t("sales.bestSeller")}
        value={stats.bestSeller ?? "—"}
        description={t("sales.bestSellerDescription")}
        icon={Star}
        iconBg="bg-amber-100 dark:bg-amber-950/40"
        iconColor="text-amber-600 dark:text-amber-400"
      />
      <StatsCard
        title={t("sales.lowStockCount")}
        value={stats.lowStockCount}
        description={t("sales.lowStockDescription")}
        icon={AlertTriangle}
        iconBg={stats.lowStockCount > 0 ? "bg-red-100 dark:bg-red-950/40" : "bg-muted"}
        iconColor={stats.lowStockCount > 0 ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}
      />
    </div>
  );
}
