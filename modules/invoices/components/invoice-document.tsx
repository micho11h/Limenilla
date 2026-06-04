"use client";

import { forwardRef } from "react";
import type { Invoice, InvoiceLayout } from "../types";

// ─── Props ────────────────────────────────────────────────────────────────────

export interface InvoiceDocumentProps {
  invoice:    Invoice;
  shopName:   string;
  logoUrl?:   string | null;
  layout?:    InvoiceLayout;
  isDuplicate?: boolean;
  locale?:    "en" | "ar";
}

// ─── Label dictionaries ───────────────────────────────────────────────────────

const LABELS = {
  en: {
    invoice: "INVOICE", to: "To", invoiceNo: "Invoice #", date: "Date",
    employee: "Cashier", items: "Items", qty: "Qty", unitPrice: "Unit Price",
    subtotal: "Subtotal", discount: "Discount", vat: "VAT", total: "TOTAL",
    payment: "Payment Method", cash: "Cash", card: "Card", transfer: "Transfer",
    note: "Note", thanks: "Thank you for your purchase!",
    copy: "COPY", paid: "PAID", refunded: "REFUNDED", cancelled: "CANCELLED",
    powered: "Powered by Limenilla",
  },
  ar: {
    invoice: "فاتورة", to: "إلى", invoiceNo: "رقم الفاتورة", date: "التاريخ",
    employee: "أمين الصندوق", items: "المنتجات", qty: "الكمية", unitPrice: "السعر",
    subtotal: "المجموع الجزئي", discount: "الخصم", vat: "ضريبة القيمة المضافة",
    total: "الإجمالي", payment: "طريقة الدفع", cash: "نقداً", card: "بطاقة",
    transfer: "تحويل", note: "ملاحظة", thanks: "شكراً لزيارتك!",
    copy: "نسخة", paid: "مدفوعة", refunded: "مُعادة", cancelled: "ملغاة",
    powered: "بواسطة Limenilla",
  },
};

function fmt(n: number): string {
  return `SAR ${n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDate(iso: string, locale: "en" | "ar"): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", {
    dateStyle: "medium", timeStyle: "short",
  }).format(new Date(iso));
}

// ─── A4 Layout ────────────────────────────────────────────────────────────────

function A4Invoice({ invoice, shopName, logoUrl, isDuplicate, locale }: Omit<InvoiceDocumentProps, "layout">) {
  const L    = LABELS[locale ?? "en"];
  const isRTL = locale === "ar";
  const statusColor = invoice.status === "paid" ? "#16a34a" : invoice.status === "refunded" ? "#d97706" : "#dc2626";
  const statusLabel = L[invoice.status];

  const styles = {
    page:       { fontFamily: isRTL ? "'Cairo', sans-serif" : "'Inter', sans-serif", direction: isRTL ? "rtl" as const : "ltr" as const, maxWidth: 680, margin: "0 auto", padding: "40px 40px 32px", background: "#fff", color: "#111", fontSize: 13, position: "relative" as const },
    header:     { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32, paddingBottom: 24, borderBottom: "2px solid #f59e0b" },
    logoBox:    { display: "flex", alignItems: "center", gap: 12 },
    shopName:   { fontSize: 22, fontWeight: 700, color: "#111" },
    tagline:    { fontSize: 11, color: "#6b7280", marginTop: 2 },
    invoiceTitle: { textAlign: (isRTL ? "left" : "right") as "left" | "right" },
    invLabel:   { fontSize: 26, fontWeight: 800, color: "#f59e0b", letterSpacing: 1 },
    invNum:     { fontSize: 13, fontWeight: 600, color: "#374151", marginTop: 4 },
    invDate:    { fontSize: 11, color: "#6b7280", marginTop: 2 },
    metaRow:    { display: "flex", justifyContent: "space-between", marginBottom: 24, gap: 16 },
    metaBox:    { flex: 1 },
    metaLabel:  { fontSize: 10, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase" as const, letterSpacing: 0.5, marginBottom: 4 },
    metaValue:  { fontSize: 13, color: "#111", fontWeight: 500 },
    table:      { width: "100%", borderCollapse: "collapse" as const, marginBottom: 24 },
    th:         { background: "#fef3c7", padding: "8px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" as const, color: "#92400e", letterSpacing: 0.3, border: "1px solid #fde68a" },
    td:         { padding: "9px 10px", fontSize: 13, border: "1px solid #f3f4f6" },
    tdAlt:      { padding: "9px 10px", fontSize: 13, border: "1px solid #f3f4f6", background: "#fafafa" },
    totals:     { marginLeft: "auto", marginRight: 0, width: 240 },
    totalRow:   { display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 13, color: "#374151" },
    totalFinal: { display: "flex", justifyContent: "space-between", padding: "10px 12px", background: "#f59e0b", borderRadius: 6, fontSize: 16, fontWeight: 800, color: "#fff", marginTop: 6 },
    footer:     { marginTop: 32, borderTop: "1px solid #e5e7eb", paddingTop: 20, textAlign: "center" as const },
    thanks:     { fontSize: 15, fontWeight: 700, color: "#f59e0b", marginBottom: 6 },
    powered:    { fontSize: 10, color: "#9ca3af" },
    watermark:  { position: "absolute" as const, top: "50%", left: "50%", transform: "translate(-50%,-50%) rotate(-30deg)", fontSize: 64, fontWeight: 900, color: "rgba(0,0,0,0.04)", pointerEvents: "none" as const, zIndex: 0, whiteSpace: "nowrap" as const, userSelect: "none" as const },
    statusBadge:{ display: "inline-block", padding: "2px 10px", borderRadius: 20, border: `1px solid ${statusColor}`, color: statusColor, fontSize: 10, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: 0.5, marginTop: 4 },
  };

  return (
    <div style={styles.page}>
      {/* Duplicate watermark */}
      {isDuplicate && <div style={styles.watermark}>{L.copy}</div>}

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.logoBox}>
          {logoUrl && <img src={logoUrl} alt="logo" style={{ height: 48, width: 48, objectFit: "contain" }} />}
          <div>
            <div style={styles.shopName}>{shopName}</div>
            <div style={styles.tagline}>Sweets & Confectionery</div>
          </div>
        </div>
        <div style={styles.invoiceTitle}>
          <div style={styles.invLabel}>{L.invoice}</div>
          <div style={styles.invNum}>{invoice.invoice_number}</div>
          <div style={styles.invDate}>{fmtDate(invoice.created_at, locale ?? "en")}</div>
          <div style={styles.statusBadge}>{statusLabel}</div>
        </div>
      </div>

      {/* Meta row */}
      <div style={styles.metaRow}>
        <div style={styles.metaBox}>
          <div style={styles.metaLabel}>{L.employee}</div>
          <div style={styles.metaValue}>{invoice.employee_name}</div>
        </div>
        {invoice.customer_name && (
          <div style={styles.metaBox}>
            <div style={styles.metaLabel}>{L.to}</div>
            <div style={styles.metaValue}>{invoice.customer_name}</div>
          </div>
        )}
        <div style={{ ...styles.metaBox, textAlign: isRTL ? "left" : "right" }}>
          <div style={styles.metaLabel}>{L.payment}</div>
          <div style={styles.metaValue}>{L[invoice.payment_method]}</div>
        </div>
      </div>

      {/* Items table */}
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={{ ...styles.th, textAlign: isRTL ? "right" : "left", width: "40%" }}>{L.items}</th>
            <th style={{ ...styles.th, textAlign: "center", width: "15%" }}>{L.qty}</th>
            <th style={{ ...styles.th, textAlign: "center", width: "25%" }}>{L.unitPrice}</th>
            <th style={{ ...styles.th, textAlign: isRTL ? "left" : "right", width: "20%" }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, i) => (
            <tr key={item.product_id}>
              <td style={i % 2 === 0 ? styles.td : styles.tdAlt}>
                <div style={{ fontWeight: 600 }}>{item.product_name}</div>
                <div style={{ fontSize: 11, color: "#6b7280" }}>{item.category} · {item.unit}</div>
              </td>
              <td style={{ ...(i % 2 === 0 ? styles.td : styles.tdAlt), textAlign: "center" }}>{item.quantity}</td>
              <td style={{ ...(i % 2 === 0 ? styles.td : styles.tdAlt), textAlign: "center" }}>{fmt(item.unit_price)}</td>
              <td style={{ ...(i % 2 === 0 ? styles.td : styles.tdAlt), textAlign: isRTL ? "left" : "right", fontWeight: 600 }}>{fmt(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div style={styles.totals}>
        <div style={styles.totalRow}><span>{L.subtotal}</span><span>{fmt(invoice.subtotal)}</span></div>
        {invoice.discount_amount > 0 && (
          <div style={{ ...styles.totalRow, color: "#16a34a" }}><span>{L.discount} ({invoice.discount_pct}%)</span><span>-{fmt(invoice.discount_amount)}</span></div>
        )}
        {invoice.tax_amount > 0 && (
          <div style={styles.totalRow}><span>{L.vat} ({(invoice.tax_rate * 100).toFixed(0)}%)</span><span>{fmt(invoice.tax_amount)}</span></div>
        )}
        <div style={styles.totalFinal}><span>{L.total}</span><span>{fmt(invoice.grand_total)}</span></div>
      </div>

      {/* Note */}
      {invoice.note && (
        <div style={{ marginTop: 20, padding: "10px 14px", background: "#fffbeb", borderRadius: 6, border: "1px solid #fde68a", fontSize: 12, color: "#92400e" }}>
          <span style={{ fontWeight: 700 }}>{L.note}: </span>{invoice.note}
        </div>
      )}

      {/* Footer */}
      <div style={styles.footer}>
        <div style={styles.thanks}>{L.thanks}</div>
        <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 8 }}>{shopName}</div>
        <div style={styles.powered}>{L.powered}</div>
      </div>
    </div>
  );
}

// ─── Thermal Layout ───────────────────────────────────────────────────────────

function ThermalReceipt({ invoice, shopName, isDuplicate, locale }: Omit<InvoiceDocumentProps, "layout">) {
  const L    = LABELS[locale ?? "en"];
  const isRTL = locale === "ar";

  const s = {
    wrap:   { fontFamily: "'Courier New', monospace", direction: isRTL ? "rtl" as const : "ltr" as const, maxWidth: 300, margin: "0 auto", padding: "16px 12px", background: "#fff", color: "#000", fontSize: 12 },
    center: { textAlign: "center" as const },
    bold:   { fontWeight: 700 },
    line:   { borderTop: "1px dashed #999", margin: "8px 0" },
    row:    { display: "flex", justifyContent: "space-between", marginBottom: 2 },
    total:  { display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 14, marginTop: 4 },
    sm:     { fontSize: 10, color: "#666" },
  };

  return (
    <div style={s.wrap}>
      <div style={{ ...s.center, ...s.bold, fontSize: 16, marginBottom: 4 }}>{shopName}</div>
      <div style={{ ...s.center, ...s.sm }}>Sweets & Confectionery</div>
      <div style={s.line} />
      <div style={s.row}><span style={s.sm}>{L.invoiceNo}:</span><span style={{ ...s.sm, fontWeight: 700 }}>{invoice.invoice_number}</span></div>
      <div style={s.row}><span style={s.sm}>{L.date}:</span><span style={s.sm}>{fmtDate(invoice.created_at, locale ?? "en")}</span></div>
      <div style={s.row}><span style={s.sm}>{L.employee}:</span><span style={s.sm}>{invoice.employee_name}</span></div>
      {invoice.customer_name && <div style={s.row}><span style={s.sm}>{L.to}:</span><span style={s.sm}>{invoice.customer_name}</span></div>}
      {isDuplicate && <div style={{ ...s.center, fontWeight: 700, fontSize: 10, marginTop: 4, letterSpacing: 2 }}>*** {L.copy} ***</div>}
      <div style={s.line} />
      {invoice.items.map(item => (
        <div key={item.product_id} style={{ marginBottom: 6 }}>
          <div style={s.bold}>{item.product_name}</div>
          <div style={s.row}><span style={s.sm}>{item.quantity} × {fmt(item.unit_price)}</span><span>{fmt(item.total)}</span></div>
        </div>
      ))}
      <div style={s.line} />
      <div style={s.row}><span>{L.subtotal}</span><span>{fmt(invoice.subtotal)}</span></div>
      {invoice.discount_amount > 0 && <div style={s.row}><span>{L.discount}</span><span>-{fmt(invoice.discount_amount)}</span></div>}
      {invoice.tax_amount > 0 && <div style={s.row}><span>{L.vat}</span><span>{fmt(invoice.tax_amount)}</span></div>}
      <div style={s.line} />
      <div style={s.total}><span>{L.total}</span><span>{fmt(invoice.grand_total)}</span></div>
      <div style={{ ...s.row, marginTop: 6 }}><span style={s.sm}>{L.payment}:</span><span style={s.sm}>{L[invoice.payment_method]}</span></div>
      {invoice.note && <div style={{ ...s.sm, marginTop: 6, fontStyle: "italic" }}>{L.note}: {invoice.note}</div>}
      <div style={s.line} />
      <div style={{ ...s.center, ...s.bold, marginTop: 8 }}>{L.thanks}</div>
      <div style={{ ...s.center, ...s.sm, marginTop: 4 }}>{L.powered}</div>
    </div>
  );
}

// ─── Export (forwardRef for printability) ─────────────────────────────────────

export const InvoiceDocument = forwardRef<HTMLDivElement, InvoiceDocumentProps>(
  function InvoiceDocument({ layout = "a4", ...props }, ref) {
    return (
      <div ref={ref} id="invoice-print-area">
        {layout === "thermal"
          ? <ThermalReceipt {...props} />
          : <A4Invoice {...props} />
        }
      </div>
    );
  }
);
