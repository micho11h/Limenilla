// ─── Enums / unions ────────────────────────────────────────────────────────────

export type InvoiceStatus  = "paid" | "refunded" | "cancelled";
export type PaymentMethod  = "cash" | "card" | "transfer";
export type InvoiceLayout  = "a4" | "thermal";

// ─── Data shapes ───────────────────────────────────────────────────────────────

export interface InvoiceItem {
  product_id:   string;
  product_name: string;
  category:     string;
  unit:         string;
  quantity:     number;
  unit_price:   number;
  total:        number;
}

export interface Invoice {
  id:             string;
  invoice_number: string;   // INV-YYYYMMDD-XXXX
  sale_id:        string;
  status:         InvoiceStatus;
  payment_method: PaymentMethod;
  customer_name?: string;
  items:          InvoiceItem[];
  subtotal:       number;
  discount_pct:   number;   // 0-100
  discount_amount: number;
  tax_rate:       number;   // e.g. 0.15 for 15%
  tax_amount:     number;
  grand_total:    number;
  employee_id:    string;
  employee_name:  string;
  note?:          string;
  created_at:     string;
  print_count:    number;
  last_printed_at?: string;
}

// ─── Input ─────────────────────────────────────────────────────────────────────

export type CreateInvoiceInput = {
  sale_id:        string;
  employee_id:    string;
  employee_name:  string;
  items:          InvoiceItem[];
  subtotal:       number;
  note?:          string;
  customer_name?: string;
  payment_method?: PaymentMethod;
  discount_pct?:  number;
  tax_rate?:      number;
};

// ─── Constants ─────────────────────────────────────────────────────────────────

export const PAYMENT_METHODS: PaymentMethod[] = ["cash", "card", "transfer"];
export const INVOICES_STORAGE_KEY = "limenilla:invoices";
