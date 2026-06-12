import { createClient } from "@/lib/supabase/client";
import type {
  SaleProduct,
  Sale,
  SaleUnit,
  CreateSaleProductInput,
  UpdateSaleProductInput,
  CreateSaleInput,
  CreateSaleResult,
  SalesStats,
} from "../types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

function throwDbError(
  error: { message?: string; details?: string; hint?: string; code?: string },
  context: string,
): never {
  console.error(`[saleProductsService] ${context}:`, {
    message: error.message,
    details: error.details,
    hint: error.hint,
    code: error.code,
  });
  throw new Error(error.message || error.details || JSON.stringify(error));
}

function toProductRow(data: CreateSaleProductInput | UpdateSaleProductInput) {
  const row: Record<string, unknown> = {};
  if (data.name !== undefined) row.name = data.name;
  if (data.category !== undefined) row.category = data.category;
  if (data.price !== undefined) row.price = data.price;
  if (data.quantity !== undefined) row.quantity = data.quantity;
  if (data.min_quantity !== undefined) row.min_quantity = data.min_quantity;
  if (data.unit !== undefined) row.unit = data.unit;
  if (data.status !== undefined) row.status = data.status;
  if (data.description !== undefined) row.description = data.description?.trim() || null;
  // image_url is stored only after running supabase/migrations/20250612_add_sale_products_image_url.sql
  if (data.image_url !== undefined && data.image_url.trim()) row.image_url = data.image_url.trim();
  return row;
}

// ─── ISaleProductService ───────────────────────────────────────────────────────
export interface ISaleProductService {
  init(): Promise<void>;
  getAll(): Promise<SaleProduct[]>;
  getById(id: string): Promise<SaleProduct | undefined>;
  create(data: CreateSaleProductInput): Promise<SaleProduct>;
  update(id: string, data: UpdateSaleProductInput): Promise<SaleProduct>;
  remove(id: string): Promise<void>;
}

class SupabaseSaleProductService implements ISaleProductService {
  async init(): Promise<void> { /* no-op: Supabase always ready */ }

  async getAll(): Promise<SaleProduct[]> {
    const { data, error } = await q()
      .from("sale_products").select("*").order("created_at", { ascending: false });
    if (error) throwDbError(error, "getAll");
    return data ?? [];
  }

  async getById(id: string): Promise<SaleProduct | undefined> {
    const { data } = await q().from("sale_products").select("*").eq("id", id).maybeSingle();
    return data ?? undefined;
  }

  async create(data: CreateSaleProductInput): Promise<SaleProduct> {
    const row = toProductRow(data);
    const { data: created, error } = await q()
      .from("sale_products").insert(row).select().single();
    if (error) throwDbError(error, "create");
    if (!created) throw new Error("Insert succeeded but no row was returned");
    return created;
  }

  async update(id: string, data: UpdateSaleProductInput): Promise<SaleProduct> {
    const patch: Record<string, unknown> = {
      ...toProductRow(data),
      updated_at: new Date().toISOString(),
    };
    // Auto-status from quantity
    if (typeof data.quantity === "number") {
      patch.status = data.quantity <= 0 ? "out_of_stock" : "available";
    }
    const { data: updated, error } = await q()
      .from("sale_products").update(patch).eq("id", id).select().single();
    if (error) throwDbError(error, "update");
    if (!updated) throw new Error("Update succeeded but no row was returned");
    return updated;
  }

  async remove(id: string): Promise<void> {
    const { error } = await q().from("sale_products").delete().eq("id", id);
    if (error) throwDbError(error, "remove");
  }
}

// ─── ISalesService ─────────────────────────────────────────────────────────────
export interface ISalesService {
  getAll(): Promise<Sale[]>;
  create(input: CreateSaleInput): Promise<CreateSaleResult>;
  getStats(): Promise<SalesStats>;
}

class SupabaseSalesService implements ISalesService {
  async getAll(): Promise<Sale[]> {
    const { data, error } = await q()
      .from("sales")
      .select("id, subtotal, employee_id, employee_name, note, created_at, sale_items(product_id, product_name, category, unit, quantity, unit_price, total)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data ?? []).map((s: any) => ({ ...s, items: s.sale_items ?? [] }));
  }

  async create(input: CreateSaleInput): Promise<CreateSaleResult> {
    const { data, error } = await q().rpc("create_sale", {
      p_employee_id:   input.employee_id,
      p_employee_name: input.employee_name,
      p_note:          input.note ?? null,
      p_items:         input.items,
    });
    if (error) throw new Error(error.message);

    const result = data as {
      sale_id: string;
      subtotal: number;
      low_stock: Array<{ name: string; quantity: number; unit: SaleUnit }>;
      error?: string;
    };
    if (result.error) throw new Error(result.error);

    const saleRow = await q().from("sales")
      .select("id, subtotal, employee_id, employee_name, note, created_at, sale_items(product_id, product_name, category, unit, quantity, unit_price, total)")
      .eq("id", result.sale_id).single();

    const sale: Sale = { ...saleRow.data, items: saleRow.data?.sale_items ?? [] };
    return { sale, lowStockProducts: result.low_stock ?? [] };
  }

  async getStats(): Promise<SalesStats> {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

    const [{ data: allSales }, { data: products }] = await Promise.all([
      q().from("sales").select("subtotal, employee_name, created_at, sale_items(product_name, quantity)"),
      q().from("sale_products").select("quantity, min_quantity"),
    ]);

    const sales = allSales ?? [];
    const todaySales = sales.filter((s: { created_at: string }) => {
      const d = new Date(s.created_at); return d >= today && d <= todayEnd;
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tally: Record<string, number> = {};
    for (const s of sales)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const i of (s as any).sale_items ?? [])
        tally[i.product_name] = (tally[i.product_name] ?? 0) + i.quantity;
    const bestSeller = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0] ?? null;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const prods = products ?? [] as any[];

    return {
      todaySalesCount: todaySales.length,
      todayRevenue:    todaySales.reduce((s: number, x: { subtotal: number }) => s + x.subtotal, 0),
      totalRevenue:    sales.reduce((s: number, x: { subtotal: number }) => s + x.subtotal, 0),
      bestSeller,
      lowStockCount:   prods.filter((p: { quantity: number; min_quantity: number }) => p.quantity > 0 && p.quantity <= p.min_quantity).length,
    };
  }
}

export const saleProductsService: ISaleProductService = new SupabaseSaleProductService();
export const salesService: ISalesService = new SupabaseSalesService();
