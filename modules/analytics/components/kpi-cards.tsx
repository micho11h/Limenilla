"use client";

import { motion } from "framer-motion";
import {
  TrendingUp, TrendingDown, ShoppingBag, DollarSign,
  Package, AlertTriangle, Users, Star, BarChart2, Minus,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAnimatedCounter } from "../hooks";
import type { AnalyticsData } from "../services";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pct(current: number, prev: number): number {
  if (prev === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - prev) / prev) * 100);
}

function fmt(n: number, isCurrency = false): string {
  if (isCurrency) return `SAR ${n.toLocaleString("en", { maximumFractionDigits: 0 })}`;
  return n.toLocaleString("en");
}

// ─── Single KPI card ──────────────────────────────────────────────────────────

interface KPICardProps {
  title: string;
  value: number;
  isCurrency?: boolean;
  suffix?: string;
  icon: React.ReactNode;
  iconBg: string;
  trendValue?: number;
  trendLabel?: string;
  delay?: number;
}

function KPICard({
  title, value, isCurrency = false, suffix = "",
  icon, iconBg, trendValue, trendLabel, delay = 0,
}: KPICardProps) {
  const animated = useAnimatedCounter(value);
  const isPos = (trendValue ?? 0) >= 0;
  const TrendIcon = trendValue === 0 ? Minus : isPos ? TrendingUp : TrendingDown;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
      className="rounded-xl border bg-card p-5 flex flex-col gap-3 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
          {icon}
        </div>
      </div>

      <div>
        <p className="text-2xl font-bold tracking-tight">
          {isCurrency ? `SAR ${animated.toLocaleString()}` : `${animated.toLocaleString()}${suffix}`}
        </p>
        {trendValue !== undefined && (
          <div className={`mt-1 flex items-center gap-1 text-xs font-medium ${isPos ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
            <TrendIcon className="h-3 w-3" />
            <span>{Math.abs(trendValue)}%</span>
            {trendLabel && <span className="text-muted-foreground font-normal">{trendLabel}</span>}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── KPI grid ──────────────────────────────────────────────────────────────────

interface Props { data: AnalyticsData; }

export function KPICards({ data }: Props) {
  const { t } = useLanguage();

  const revTrend  = pct(data.periodRevenue, data.prevRevenue);
  const ordTrend  = pct(data.periodOrders,  data.prevOrders);

  const cards: KPICardProps[] = [
    {
      title: t("analytics.kpiPeriodRevenue"),
      value: data.periodRevenue,
      isCurrency: true,
      icon: <DollarSign className="h-4 w-4 text-amber-600" />,
      iconBg: "bg-amber-50 dark:bg-amber-950/30",
      trendValue: revTrend,
      trendLabel: t("analytics.vsPrev"),
    },
    {
      title: t("analytics.kpiTodayRevenue"),
      value: data.todayRevenue,
      isCurrency: true,
      icon: <ShoppingBag className="h-4 w-4 text-sky-600" />,
      iconBg: "bg-sky-50 dark:bg-sky-950/30",
    },
    {
      title: t("analytics.kpiOrders"),
      value: data.periodOrders,
      icon: <BarChart2 className="h-4 w-4 text-violet-600" />,
      iconBg: "bg-violet-50 dark:bg-violet-950/30",
      trendValue: ordTrend,
      trendLabel: t("analytics.vsPrev"),
    },
    {
      title: t("analytics.kpiAvgOrder"),
      value: Math.round(data.avgOrderValue),
      isCurrency: true,
      icon: <TrendingUp className="h-4 w-4 text-emerald-600" />,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      title: t("analytics.kpiTotalRevenue"),
      value: data.totalRevenue,
      isCurrency: true,
      icon: <DollarSign className="h-4 w-4 text-primary" />,
      iconBg: "bg-primary/10",
    },
    {
      title: t("analytics.kpiBestSeller"),
      value: data.topProducts[0]?.unitsSold ?? 0,
      suffix: ` ${t("analytics.units")}`,
      icon: <Star className="h-4 w-4 text-yellow-500" />,
      iconBg: "bg-yellow-50 dark:bg-yellow-950/30",
    },
    {
      title: t("analytics.kpiLowStock"),
      value: data.lowStockCount,
      icon: <AlertTriangle className="h-4 w-4 text-orange-500" />,
      iconBg: "bg-orange-50 dark:bg-orange-950/30",
    },
    {
      title: t("analytics.kpiEmployees"),
      value: data.activeEmployees,
      icon: <Users className="h-4 w-4 text-blue-600" />,
      iconBg: "bg-blue-50 dark:bg-blue-950/30",
    },
  ];

  return (
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
      {cards.map((card, i) => (
        <KPICard key={card.title} {...card} delay={i * 0.06} />
      ))}
    </div>
  );
}
