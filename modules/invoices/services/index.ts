import { createClient } from "@/lib/supabase/client";
import type { Invoice, CreateInvoiceInput, InvoiceStatus } from "../types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

async function nextInvoiceNumber(): Promise<string> {
  const { data } = await q()
    .from("invoices").select("invoice_number").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return "INV-0001";
  const n = parseInt((data.invoice_number as string).replace(/\D/g, ""), 10);
  return `INV-${String((isNaN(n) ? 0 : n) + 1).padStart(4, "0")}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRow(row: any): Invoice {
  return { ...row, items: row.items ?? [], updated_at: row.updated_at };
}

export const invoiceService = {
  async getAll(): Promise<Invoice[]> {
    const { data, error } = await q()
      .from("invoices").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapRow);
  },

  async getById(id: string): Promise<Invoice | null> {
    const { data } = await q().from("invoices").select("*").eq("id", id).maybeSingle();
    return data ? mapRow(data) : null;
  },

  async getBySaleId(saleId: string): Promise<Invoice | null> {
    const { data } = await q().from("invoices").select("*").eq("sale_id", saleId).maybeSingle();
    return data ? mapRow(data) : null;
  },

  async create(input: CreateInvoiceInput): Promise<Invoice> {
    const invoice_number = await nextInvoiceNumber();
    const discountPct    = input.discount_pct  ?? 0;
    const taxRate        = input.tax_rate       ?? 0;
    const discountAmount = (input.subtotal * discountPct) / 100;
    const taxAmount      = ((input.subtotal - discountAmount) * taxRate);
    const grandTotal     = input.subtotal - discountAmount + taxAmount;

    const { data, error } = await q().from("invoices").insert({
      invoice_number,
      sale_id:         input.sale_id,
      status:          "paid",
      payment_method:  input.payment_method  ?? "cash",
      customer_name:   input.customer_name   ?? null,
      items:           input.items,
      subtotal:        input.subtotal,
      discount_pct:    discountPct,
      discount_amount: discountAmount,
      tax_rate:        taxRate,
      tax_amount:      taxAmount,
      grand_total:     grandTotal,
      employee_id:     input.employee_id,
      employee_name:   input.employee_name,
      note:            input.note ?? null,
      print_count:     0,
    }).select().single();
    if (error) throw error;
    return mapRow(data);
  },

  async markPrinted(id: string): Promise<Invoice> {
    const { data: cur } = await q().from("invoices").select("print_count").eq("id", id).single();
    const { data, error } = await q().from("invoices").update({
      print_count:    (cur?.print_count ?? 0) + 1,
      last_printed_at: new Date().toISOString(),
      updated_at:      new Date().toISOString(),
    }).eq("id", id).select().single();
    if (error) throw error;
    return mapRow(data);
  },

  async updateStatus(id: string, status: InvoiceStatus): Promise<Invoice> {
    const { data, error } = await q().from("invoices")
      .update({ status, updated_at: new Date().toISOString() }).eq("id", id).select().single();
    if (error) throw error;
    return mapRow(data);
  },

  async updatePaymentMethod(id: string, method: Invoice["payment_method"]): Promise<Invoice> {
    const { data, error } = await q().from("invoices")
      .update({ payment_method: method, updated_at: new Date().toISOString() }).eq("id", id).select().single();
    if (error) throw error;
    return mapRow(data);
  },

  async updateCustomerName(id: string, name: string): Promise<Invoice> {
    const { data, error } = await q().from("invoices")
      .update({ customer_name: name, updated_at: new Date().toISOString() }).eq("id", id).select().single();
    if (error) throw error;
    return mapRow(data);
  },

  async delete(id: string): Promise<void> {
    const { error } = await q().from("invoices").delete().eq("id", id);
    if (error) throw error;
  },
};
