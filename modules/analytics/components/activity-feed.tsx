"use client";

import { useEffect, useState } from "react";
import { ShoppingBag, Package, UserCheck, FileText, Activity } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { createClient } from "@/lib/supabase/client";

// ─── Activity types ───────────────────────────────────────────────────────────

type ActivityType = "sale" | "product" | "employee" | "note" | "inventory";

interface FeedItem {
  id: string;
  type: ActivityType;
  title: string;
  time: string;
  relTime: string;
}

const TYPE_CONFIG: Record<ActivityType, { icon: React.ReactNode; cls: string }> = {
  sale:      { icon: <ShoppingBag className="h-3.5 w-3.5" />, cls: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" },
  product:   { icon: <Package className="h-3.5 w-3.5" />,     cls: "bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400" },
  employee:  { icon: <UserCheck className="h-3.5 w-3.5" />,   cls: "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400" },
  note:      { icon: <FileText className="h-3.5 w-3.5" />,    cls: "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400" },
  inventory: { icon: <Activity className="h-3.5 w-3.5" />,    cls: "bg-pink-50 text-pink-600 dark:bg-pink-950/40 dark:text-pink-400" },
};

function relativeTime(isoStr: string): string {
  const diff = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ActivityFeed() {
  const { t } = useLanguage();
  const [items, setItems] = useState<FeedItem[]>([]);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabase = createClient() as any;
    const feed: FeedItem[] = [];

    async function loadFeed() {
      try {
        const [salesRes, logsRes] = await Promise.all([
          supabase.from("sales")
            .select("id, created_at, employee_name, subtotal, sale_items(product_name)")
            .order("created_at", { ascending: false }).limit(8),
          supabase.from("activity_logs")
            .select("id, action, target_name, actor_name, created_at")
            .order("created_at", { ascending: false }).limit(5),
        ]);

        for (const s of (salesRes.data ?? [])) {
          const firstName = (s.sale_items?.[0]?.product_name as string) ?? "sale";
          const extra = s.sale_items?.length > 1 ? ` +${s.sale_items.length - 1}` : "";
          feed.push({
            id: s.id, type: "sale",
            title: `${s.employee_name} — ${firstName}${extra} · SAR ${(s.subtotal as number).toFixed(0)}`,
            time: s.created_at, relTime: relativeTime(s.created_at),
          });
        }

        for (const l of (logsRes.data ?? [])) {
          feed.push({
            id: l.id, type: "employee",
            title: `${l.actor_name ?? "System"}: ${(l.action as string).replace(/_/g, " ")}${l.target_name ? ` — ${l.target_name}` : ""}`,
            time: l.created_at, relTime: relativeTime(l.created_at),
          });
        }
      } catch { /**/ }

      feed.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
      setItems(feed.slice(0, 12));
    }

    loadFeed();
  }, []);

  return (
    <div className="rounded-xl border bg-card p-5 space-y-4">
      <h3 className="text-sm font-semibold">{t("analytics.activityFeed")}</h3>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">{t("analytics.noData")}</p>
      ) : (
        <div className="space-y-2 max-h-[360px] overflow-y-auto">
          {items.map(item => {
            const cfg = TYPE_CONFIG[item.type];
            return (
              <div key={item.id} className="flex items-start gap-3 py-1.5 px-1 rounded-lg hover:bg-muted/40 transition-colors">
                <div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${cfg.cls}`}>
                  {cfg.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-foreground leading-snug truncate">{item.title}</p>
                </div>
                <span className="shrink-0 text-[10px] text-muted-foreground whitespace-nowrap">{item.relTime}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
