"use client";

import { motion } from "framer-motion";
import {
  TrendingUp, TrendingDown, AlertTriangle, Star,
  Calendar, Trophy, Lightbulb,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import type { Insight } from "../services";

const ICON_MAP: Record<string, React.ReactNode> = {
  TrendingUp:    <TrendingUp className="h-4 w-4" />,
  TrendingDown:  <TrendingDown className="h-4 w-4" />,
  AlertTriangle: <AlertTriangle className="h-4 w-4" />,
  Star:          <Star className="h-4 w-4" />,
  Calendar:      <Calendar className="h-4 w-4" />,
  Trophy:        <Trophy className="h-4 w-4" />,
};

const TYPE_STYLE: Record<Insight["type"], string> = {
  success: "border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/50 dark:bg-emerald-950/20",
  warning: "border-amber-200 bg-amber-50/70 dark:border-amber-800/50 dark:bg-amber-950/20",
  info:    "border-sky-200 bg-sky-50/70 dark:border-sky-800/50 dark:bg-sky-950/20",
};
const ICON_STYLE: Record<Insight["type"], string> = {
  success: "text-emerald-600 dark:text-emerald-400",
  warning: "text-amber-600 dark:text-amber-400",
  info:    "text-sky-600 dark:text-sky-400",
};

interface Props { insights: Insight[]; }

export function InsightCards({ insights }: Props) {
  const { t } = useLanguage();

  if (!insights.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Lightbulb className="h-4 w-4 text-amber-500" />
        <h3 className="text-sm font-semibold">{t("analytics.insights")}</h3>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {insights.map((ins, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, delay: i * 0.08 }}
            className={cn("rounded-xl border p-4 space-y-2", TYPE_STYLE[ins.type])}
          >
            <div className={cn("flex items-center gap-2", ICON_STYLE[ins.type])}>
              {ICON_MAP[ins.icon] ?? <Lightbulb className="h-4 w-4" />}
              <p className="text-xs font-semibold">{ins.title}</p>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{ins.body}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
