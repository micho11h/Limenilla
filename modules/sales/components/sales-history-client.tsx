"use client";

import { useState, useMemo } from "react";
import { Search, ChevronDown, ChevronRight, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useSales } from "../hooks/use-sales";
import type { Sale } from "../types";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

function formatDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function SaleRow({ sale, fmt }: { sale: Sale; fmt: (n: number) => string }) {
  const { t, locale } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr
        className="group hover:bg-muted/30 transition-colors cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            {expanded
              ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
            <span className="font-mono text-xs text-muted-foreground">
              #{sale.id.slice(0, 8).toUpperCase()}
            </span>
          </div>
        </td>
        <td className="px-4 py-3 hidden sm:table-cell">
          <p className="text-sm font-medium">{sale.employee_name}</p>
        </td>
        <td className="px-4 py-3 hidden md:table-cell text-xs text-muted-foreground">
          {formatDate(sale.created_at, locale)}
        </td>
        <td className="px-4 py-3">
          <Badge variant="secondary" className="text-xs">{sale.items.length} {t("sales.items")}</Badge>
        </td>
        <td className="px-4 py-3 text-end font-semibold tabular-nums text-primary">
          {fmt(sale.subtotal)}
        </td>
      </tr>

      {/* Expanded items */}
      {expanded && (
        <tr>
          <td colSpan={5} className="px-4 pb-3 bg-muted/20">
            <div className="rounded-lg border bg-card divide-y overflow-hidden">
              <div className="grid grid-cols-4 px-3 py-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide bg-muted/40">
                <span>{t("sales.productName")}</span>
                <span className="text-center">{t("sales.quantity")}</span>
                <span className="text-center">{t("sales.unitPrice")}</span>
                <span className="text-end">{t("sales.total")}</span>
              </div>
              {sale.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-4 px-3 py-2 text-sm items-center">
                  <span className="font-medium">{item.product_name}</span>
                  <span className="text-center text-muted-foreground">{item.quantity} {t(`sales.unit_${item.unit}`)}</span>
                  <span className="text-center tabular-nums">{fmt(item.unit_price)}</span>
                  <span className="text-end font-semibold tabular-nums">{fmt(item.total)}</span>
                </div>
              ))}
              {sale.note && (
                <div className="px-3 py-2 text-xs text-muted-foreground italic">
                  {t("sales.note")}: {sale.note}
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function SalesHistoryClient() {
  const { t, locale } = useLanguage();
  const { sales, loading } = useSales();
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week">("all");

  const fmt = (n: number) =>
    new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-US", {
      style: "currency", currency: "SAR", maximumFractionDigits: 2,
    }).format(n);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const now = new Date();
    return sales.filter((s) => {
      const matchSearch = !q || s.employee_name.toLowerCase().includes(q) ||
        s.items.some((i) => i.product_name.toLowerCase().includes(q));
      const d = new Date(s.created_at);
      const matchDate =
        dateFilter === "all" ? true :
        dateFilter === "today" ? d.toDateString() === now.toDateString() :
        d >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return matchSearch && matchDate;
    });
  }, [sales, search, dateFilter]);

  const totalFiltered = filtered.reduce((s, x) => s + x.subtotal, 0);

  return (
    <PageContainer>
      <PageHeader title={t("sales.historyTitle")} description={t("sales.historyDescription")} />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("sales.historySearch")} className="ps-9" />
        </div>
        <div className="flex gap-1.5">
          {(["all", "today", "week"] as const).map((f) => (
            <button key={f} onClick={() => setDateFilter(f)}
              className={cn("rounded-full px-3 py-1.5 text-xs font-medium border transition-colors",
                dateFilter === f ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/40")}>
              {t(`sales.filter_${f}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Summary strip */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between rounded-lg bg-muted/40 border px-4 py-2.5 text-sm">
          <span className="text-muted-foreground">{filtered.length} {t("sales.salesFound")}</span>
          <span className="font-semibold">{t("sales.total")}: <span className="text-primary">{fmt(totalFiltered)}</span></span>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-xs text-muted-foreground uppercase tracking-wide">
              <th className="px-4 py-3 text-start">{t("sales.saleId")}</th>
              <th className="px-4 py-3 text-start hidden sm:table-cell">{t("sales.employee")}</th>
              <th className="px-4 py-3 text-start hidden md:table-cell">{t("sales.date")}</th>
              <th className="px-4 py-3 text-start">{t("sales.items")}</th>
              <th className="px-4 py-3 text-end">{t("sales.total")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={5} className="py-12 text-center text-muted-foreground">{t("sales.loading")}</td></tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="flex flex-col items-center gap-2 py-16 text-center">
                    <ClipboardList className="h-10 w-10 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">{t("sales.noHistory")}</p>
                  </div>
                </td>
              </tr>
            ) : filtered.map((sale) => (
              <SaleRow key={sale.id} sale={sale} fmt={fmt} />
            ))}
          </tbody>
        </table>
      </div>
    </PageContainer>
  );
}
