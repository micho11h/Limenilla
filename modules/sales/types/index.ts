export type SaleUnit = "piece" | "box" | "tray" | "kg";
export type ProductStatus = "available" | "out_of_stock";

export const SALE_UNITS: SaleUnit[] = ["piece", "box", "tray", "kg"];

export const PRODUCT_CATEGORIES = [
  "Baklava",
  "Kunafa",
  "Chocolates",
  "Cakes",
  "Cookies",
  "Candy",
  "Other",
] as const;

export const CATEGORY_EMOJI: Record<string, string> = {
  Baklava:    "🍮",
  Kunafa:     "🫕",
  Chocolates: "🍫",
  Cakes:      "🎂",
  Cookies:    "🍪",
  Candy:      "🍬",
  Other:      "🛍️",
};

// ─── Sale Product (POS catalog item) ─────────────────────────────────────────

export interface SaleProduct {
  id: string;
  name: string;
  category: string;
  image_url?: string;
  price: number;
  quantity: number;      // current available stock
  min_quantity: number;  // low-stock threshold for alerts
  unit: SaleUnit;
  status: ProductStatus;
  description?: string;
  created_at: string;
  updated_at: string;
}

export type CreateSaleProductInput = Omit<SaleProduct, "id" | "created_at" | "updated_at">;
export type UpdateSaleProductInput = Partial<CreateSaleProductInput>;

// ─── Sale record ──────────────────────────────────────────────────────────────

export interface SaleItem {
  product_id: string;
  product_name: string;
  category: string;
  unit: SaleUnit;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Sale {
  id: string;
  items: SaleItem[];
  subtotal: number;
  employee_id: string;
  employee_name: string;
  note?: string;
  created_at: string;
}

export type CreateSaleInput = {
  items: { product_id: string; quantity: number }[];
  employee_id: string;
  employee_name: string;
  note?: string;
};

// ─── Stats ────────────────────────────────────────────────────────────────────

export interface SalesStats {
  todaySalesCount: number;
  todayRevenue: number;
  totalRevenue: number;
  bestSeller: string | null;
  lowStockCount: number;
}

// ─── Result from createSale (includes which products went low-stock) ──────────

export interface CreateSaleResult {
  sale: Sale;
  lowStockProducts: Array<{ name: string; quantity: number; unit: SaleUnit }>;
}
