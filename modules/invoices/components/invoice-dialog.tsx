"use client";

import { useRef, useState } from "react";
import { Printer, Download, X, Maximize2, Receipt, User, CreditCard, LayoutTemplate } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/i18n/context";
import { useBranding } from "@/modules/settings/branding/context";
import { invoiceService } from "../services";
import type { Invoice, InvoiceLayout, PaymentMethod } from "../types";
import { PAYMENT_METHODS } from "../types";
import { InvoiceDocument } from "./invoice-document";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// ─── Print helper ─────────────────────────────────────────────────────────────

function printInvoiceElement(el: HTMLElement, invoiceNumber: string) {
  const win = window.open("", `inv_${invoiceNumber}`, "width=860,height=700");
  if (!win) return;

  const allStyles = Array.from(document.querySelectorAll("style"))
    .map(s => s.outerHTML).join("");

  win.document.write(`<!DOCTYPE html><html><head>
    <meta charset="utf-8"><title>${invoiceNumber}</title>
    ${allStyles}
    <style>
      body{margin:0;padding:16px;background:#fff}
      @media print{@page{margin:1cm}body{padding:0}}
    </style>
  </head><body>${el.innerHTML}</body></html>`);
  win.document.close();
  setTimeout(() => { win.focus(); win.print(); }, 400);
}

// ─── Payment method chip ──────────────────────────────────────────────────────

function PayChip({ method, selected, onSelect }: { method: PaymentMethod; selected: boolean; onSelect: () => void }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
        selected ? "border-primary bg-primary/10 text-primary" : "border-input text-muted-foreground hover:border-primary/40"
      )}
    >
      {t(`invoice.payment_${method}`)}
    </button>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  invoice: Invoice;
  open: boolean;
  onClose: () => void;
  isDuplicate?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function InvoiceDialog({ invoice: initialInvoice, open, onClose, isDuplicate = false }: Props) {
  const { t, locale } = useLanguage();
  const { branding } = useBranding();

  const [layout, setLayout]           = useState<InvoiceLayout>("a4");
  const [invoice, setInvoice]         = useState<Invoice>(initialInvoice);
  const [customerName, setCustomerName] = useState(initialInvoice.customer_name ?? "");
  const [fullscreen, setFullscreen]   = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // ── Sync customer name ────────────────────────────────────────────────────
  async function applyCustomerName() {
    const updated = await invoiceService.updateCustomerName(invoice.id, customerName);
    setInvoice(updated);
  }

  // ── Payment method ────────────────────────────────────────────────────────
  async function selectPayment(method: PaymentMethod) {
    const updated = await invoiceService.updatePaymentMethod(invoice.id, method);
    setInvoice(updated);
  }

  // ── Print ─────────────────────────────────────────────────────────────────
  function handlePrint() {
    if (!printRef.current) return;
    printInvoiceElement(printRef.current, invoice.invoice_number);
    invoiceService.markPrinted(invoice.id).catch(() => {});
    toast.success(t("invoice.printSuccess"));
  }

  // ── Download PDF (opens print dialog — user saves as PDF) ─────────────────
  function handleDownloadPDF() {
    handlePrint();
    toast.info(t("invoice.pdfHint"), { duration: 5000 });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent
        className={cn(
          "flex flex-col gap-0 p-0 overflow-hidden",
          fullscreen
            ? "w-screen h-screen max-w-none rounded-none"
            : "max-w-3xl max-h-[92vh]"
        )}
      >
        {/* ── Toolbar ───────────────────────────────────────────────────── */}
        <DialogHeader className="flex-row items-center justify-between px-5 py-3 border-b bg-muted/30 shrink-0 space-y-0">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-primary" />
            <DialogTitle className="text-sm font-semibold">
              {t("invoice.invoiceTitle")} — {invoice.invoice_number}
            </DialogTitle>
            {isDuplicate && (
              <span className="rounded-full bg-amber-100 text-amber-700 text-[10px] px-2 py-0.5 font-semibold">
                {t("invoice.copy")}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setFullscreen(v => !v)} title="Fullscreen">
              <Maximize2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </DialogHeader>

        {/* ── Options bar ───────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-b bg-muted/10 shrink-0">
          {/* Layout toggle */}
          <div className="flex items-center gap-1.5">
            <LayoutTemplate className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{t("invoice.layout")}:</span>
            {(["a4", "thermal"] as const).map(l => (
              <button
                key={l}
                type="button"
                onClick={() => setLayout(l)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-all border",
                  layout === l ? "border-primary bg-primary/10 text-primary" : "border-input text-muted-foreground"
                )}
              >
                {t(`invoice.layout_${l}`)}
              </button>
            ))}
          </div>

          {/* Payment method */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{t("invoice.payment")}:</span>
            {PAYMENT_METHODS.map(m => (
              <PayChip key={m} method={m} selected={invoice.payment_method === m} onSelect={() => selectPayment(m)} />
            ))}
          </div>

          {/* Customer name */}
          <div className="flex items-center gap-1.5 ms-auto">
            <User className="h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              onBlur={applyCustomerName}
              placeholder={t("invoice.customerPlaceholder")}
              className="h-7 w-36 text-xs"
            />
          </div>
        </div>

        {/* ── Invoice preview ────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto bg-muted/20 p-4">
          <div className="mx-auto shadow-lg rounded-lg overflow-hidden border bg-white" style={{ maxWidth: layout === "thermal" ? 300 : 680 }}>
            <InvoiceDocument
              ref={printRef}
              invoice={invoice}
              shopName={branding.shopName || "Limenilla"}
              logoUrl={branding.logoUrl}
              layout={layout}
              isDuplicate={isDuplicate}
              locale={locale as "en" | "ar"}
            />
          </div>
        </div>

        {/* ── Action buttons ─────────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t bg-muted/10 shrink-0">
          <Button variant="outline" onClick={onClose}>
            <X className="h-4 w-4 me-1.5" />
            {t("invoice.close")}
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleDownloadPDF}>
              <Download className="h-4 w-4 me-1.5" />
              {t("invoice.downloadPdf")}
            </Button>
            <Button onClick={handlePrint} className="gap-1.5">
              <Printer className="h-4 w-4" />
              {t("invoice.print")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
