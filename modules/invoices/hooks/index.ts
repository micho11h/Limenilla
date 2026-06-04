"use client";

import { useState, useEffect, useCallback } from "react";
import { invoiceService } from "../services";
import type { Invoice, InvoiceStatus, CreateInvoiceInput } from "../types";

// ─── Main invoices hook ────────────────────────────────────────────────────────

export function useInvoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading]   = useState(true);

  const load = useCallback(async () => {
    try { setInvoices(await invoiceService.getAll()); }
    catch { /* errors surface via toast in callers */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createInvoice = useCallback(async (input: CreateInvoiceInput): Promise<Invoice> => {
    const inv = await invoiceService.create(input);
    await load();
    return inv;
  }, [load]);

  const updateStatus = useCallback(async (id: string, status: InvoiceStatus) => {
    await invoiceService.updateStatus(id, status);
    await load();
  }, [load]);

  const updatePaymentMethod = useCallback(async (id: string, method: Invoice["payment_method"]) => {
    await invoiceService.updatePaymentMethod(id, method);
    await load();
  }, [load]);

  const updateCustomerName = useCallback(async (id: string, name: string) => {
    await invoiceService.updateCustomerName(id, name);
    await load();
  }, [load]);

  const markPrinted = useCallback(async (id: string) => {
    await invoiceService.markPrinted(id);
    await load();
  }, [load]);

  return {
    invoices, loading, refresh: load,
    createInvoice, updateStatus, updatePaymentMethod,
    updateCustomerName, markPrinted,
  };
}

// ─── Single-invoice hook (for dialogs) ────────────────────────────────────────

export function useInvoice(id: string | null) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);

  useEffect(() => {
    if (!id) { setInvoice(null); return; }
    invoiceService.getById(id).then(v => setInvoice(v)).catch(() => setInvoice(null));
  }, [id]);

  const refresh = useCallback(() => {
    if (id) invoiceService.getById(id).then(v => setInvoice(v)).catch(() => {});
  }, [id]);

  return { invoice, refresh };
}
