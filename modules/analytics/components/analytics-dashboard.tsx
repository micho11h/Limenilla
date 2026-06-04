"use client";

import { useState } from "react";
import { RefreshCw, LayoutDashboard } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAnalytics } from "../hooks";
import type { DateRange } from "../services";
import { DateFilter } from "./date-filter";
import { KPICards } from "./kpi-cards";
import { RevenueChart } from "./revenue-chart";
import { ProductChart } from "./product-chart";
import { CategoryChart } from "./category-chart";
import { TopProducts } from "./top-products";
import { EmployeePerformance } from "./employee-performance";
import { ActivityFeed } from "./activity-feed";
import { InsightCards } from "./insight-cards";
import { Button } from "@/components/ui/button";

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonCard({ h = 120 }: { h?: number }) {
  return <div className="rounded-xl border bg-card animate-pulse" style={{ height: h }} />;
}

// ─── Main dashboard ───────────────────────────────────────────────────────────

export function AnalyticsDashboard() {
  const { t } = useLanguage();
  const [range, setRange] = useState<DateRange>("30d");
  const { data, loading, refresh } = useAnalytics(range);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <LayoutDashboard className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">{t("analytics.title")}</h1>
            <p className="text-xs text-muted-foreground">{t("analytics.subtitle")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <DateFilter value={range} onChange={setRange} />
          <Button
            variant="ghost" size="icon" className="h-9 w-9 shrink-0"
            onClick={refresh} title={t("analytics.refresh")}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* ── KPI cards ───────────────────────────────────────────────────────── */}
      {loading || !data ? (
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} h={100} />)}
        </div>
      ) : (
        <KPICards data={data} />
      )}

      {/* ── Insights ────────────────────────────────────────────────────────── */}
      {data && data.insights.length > 0 && (
        <InsightCards insights={data.insights} />
      )}

      {/* ── Revenue + Category ──────────────────────────────────────────────── */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {loading || !data ? <SkeletonCard h={288} /> : <RevenueChart data={data.dailyData} />}
        </div>
        <div className="lg:col-span-1">
          {loading || !data ? <SkeletonCard h={288} /> : <CategoryChart data={data.categoryDist} />}
        </div>
      </div>

      {/* ── Product bar + Employee ───────────────────────────────────────────── */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          {loading || !data ? <SkeletonCard h={280} /> : <ProductChart products={data.topProducts} />}
        </div>
        <div>
          {loading || !data ? <SkeletonCard h={280} /> : <EmployeePerformance employees={data.employeePerf} />}
        </div>
      </div>

      {/* ── Top Products + Activity Feed ─────────────────────────────────────── */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          {loading || !data ? <SkeletonCard h={300} /> : <TopProducts products={data.topProducts} />}
        </div>
        <ActivityFeed />
      </div>
    </div>
  );
}
