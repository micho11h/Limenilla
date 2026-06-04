"use client";

import { useState, useMemo } from "react";
import { Search, FileText, Printer, Eye, CheckCircle, RefreshCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { useInvoices, useInvoice } from "../hooks";
import type { Invoice, InvoiceStatus } from "../types";
import { InvoiceDialog } from "./invoice-dialog";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", {
    dateStyle: "short", timeStyle: "short",
  }).format(new Date(iso));
}

const STATUS_STYLE: Record<InvoiceStatus, string> = {
  paid:      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
  refunded:  "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
  cancelled: "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800",
};

// ─── Main component ───────────────────────────────────────────────────────────

export function InvoiceHistoryClient() {
  const { t, locale } = useLanguage();
  const { isManager } = useAuth();
  const { invoices, loading, refresh, updateStatus } = useInvoices();

  const [search,     setSearch]     = useState("");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | InvoiceStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);

  const fmt = (n: number) =>
    new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-US", {
      style: "currency", currency: "SAR", maximumFractionDigits: 2,
    }).format(n);

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q   = search.toLowerCase();
    const now = new Date();
    return invoices.filter(inv => {
      const matchSearch = !q ||
        inv.invoice_number.toLowerCase().includes(q) ||
        inv.employee_name.toLowerCase().includes(q) ||
        (inv.customer_name ?? "").toLowerCase().includes(q) ||
        inv.items.some(i => i.product_name.toLowerCase().includes(q));
      const d = new Date(inv.created_at);
      const matchDate =
        dateFilter === "all"   ? true :
        dateFilter === "today" ? d.toDateString() === now.toDateString() :
        d >= new Date(now.getTime() - 7 * 86400000);
      const matchStatus = statusFilter === "all" || inv.status === statusFilter;
      return matchSearch && matchDate && matchStatus;
    });
  }, [invoices, search, dateFilter, statusFilter]);

  const totalFiltered = filtered.reduce((s, i) => s + i.grand_total, 0);

  // ── Actions ───────────────────────────────────────────────────────────────
  function openView(id: string, duplicate = false) {
    setIsDuplicate(duplicate);
    setSelectedId(id);
  }

  async function handleStatusChange(id: string, status: InvoiceStatus) {
    if (!isManager) return;
    await updateStatus(id, status);
    toast.success(t("invoice.statusUpdated"));
  }

  const { invoice: selectedInvoice } = useInvoice(selectedId);

  return (
    <PageContainer>
      <PageHeader title={t("invoice.historyTitle")} description={t("invoice.historyDescription")} />

      {/* ── Filters ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder={t("invoice.searchPlaceholder")}
            className="ps-9"
          />
        </div>

        {/* Date filter */}
        <div className="flex gap-1.5">
          {(["all", "today", "week"] as const).map(f => (
            <button key={f} onClick={() => setDateFilter(f)}
              className={cn("rounded-full px-3 py-1.5 text-xs font-medium border transition-colors",
                dateFilter === f ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/40")}>
              {t(`sales.filter_${f}`)}
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div className="flex gap-1.5">
          {(["all", "paid", "refunded", "cancelled"] as const).map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={cn("rounded-full px-3 py-1.5 text-xs font-medium border transition-colors",
                statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/40")}>
              {s === "all" ? t("invoice.statusAll") : t(`invoice.status_${s}`)}
            </button>
          ))}
        </div>
      </div>

      {/* ── Summary ─────────────────────────────────────────────────────── */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between rounded-lg bg-muted/40 border px-4 py-2.5 text-sm">
          <span className="text-muted-foreground">{filtered.length} {t("invoice.invoicesFound")}</span>
          <span className="font-semibold">{t("invoice.grandTotal")}: <span className="text-primary">{fmt(totalFiltered)}</span></span>
        </div>
      )}

      {/* ── Table ───────────────────────────────────────────────────────── */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-xs text-muted-foreground uppercase tracking-wide">
              <th className="px-4 py-3 text-start">{t("invoice.colNumber")}</th>
              <th className="px-4 py-3 text-start hidden sm:table-cell">{t("invoice.colEmployee")}</th>
              <th className="px-4 py-3 text-start hidden md:table-cell">{t("invoice.colDate")}</th>
              <th className="px-4 py-3 text-start hidden lg:table-cell">{t("invoice.colPayment")}</th>
              <th className="px-4 py-3 text-start">{t("invoice.colStatus")}</th>
              <th className="px-4 py-3 text-end">{t("invoice.colTotal")}</th>
              <th className="px-4 py-3 text-end">{t("invoice.colActions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={7} className="py-12 text-center text-muted-foreground">{t("sales.loading")}</td></tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className="flex flex-col items-center gap-2 py-16 text-center">
                    <FileText className="h-10 w-10 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">{t("invoice.noInvoices")}</p>
                  </div>
                </td>
              </tr>
            ) : filtered.map(inv => (
              <tr key={inv.id} className="hover:bg-muted/20 transition-colors group">
                <td className="px-4 py-3">
                  <span className="font-mono text-xs font-semibold">{inv.invoice_number}</span>
                  {inv.print_count > 0 && (
                    <span className="ms-2 text-[10px] text-muted-foreground">×{inv.print_count} {t("invoice.printed")}</span>
                  )}
                </td>
                <td className="px-4 py-3 hidden sm:table-cell text-sm">{inv.employee_name}</td>
                <td className="px-4 py-3 hidden md:table-cell text-xs text-muted-foreground">{formatDate(inv.created_at, locale)}</td>
                <td className="px-4 py-3 hidden lg:table-cell text-xs capitalize">{t(`invoice.payment_${inv.payment_method}`)}</td>
                <td className="px-4 py-3">
                  <Badge className={cn("text-[10px] border", STATUS_STYLE[inv.status])}>
                    {t(`invoice.status_${inv.status}`)}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-end font-semibold text-primary tabular-nums">{fmt(inv.grand_total)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-7 w-7" title={t("invoice.view")} onClick={() => openView(inv.id)}>
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" title={t("invoice.requestCopy")} onClick={() => openView(inv.id, true)}>
                      <Printer className="h-3.5 w-3.5" />
                    </Button>
                    {isManager && inv.status === "paid" && (
                      <>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-600 hover:text-amber-700" title={t("invoice.markRefunded")} onClick={() => handleStatusChange(inv.id, "refunded")}>
                          <RefreshCcw className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/70 hover:text-destructive" title={t("invoice.markCancelled")} onClick={() => handleStatusChange(inv.id, "cancelled")}>
                          <XCircle className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                    {isManager && inv.status !== "paid" && (
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600 hover:text-emerald-700" title={t("invoice.markPaid")} onClick={() => handleStatusChange(inv.id, "paid")}>
                        <CheckCircle className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Invoice dialog ───────────────────────────────────────────────── */}
      {selectedInvoice && (
        <InvoiceDialog
          invoice={selectedInvoice}
          open={!!selectedId}
          onClose={() => { setSelectedId(null); refresh(); }}
          isDuplicate={isDuplicate}
        />
      )}
    </PageContainer>
  );
}
