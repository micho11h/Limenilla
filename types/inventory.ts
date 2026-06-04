import type { Database } from "./supabase";

export type InventoryItem = Database["public"]["Tables"]["inventory"]["Row"];
export type InventoryInsert = Database["public"]["Tables"]["inventory"]["Insert"];
export type InventoryUpdate = Database["public"]["Tables"]["inventory"]["Update"];

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export function getStockStatus(
  quantity: number,
  minimumQuantity: number
): StockStatus {
  if (quantity <= 0) return "out_of_stock";
  if (quantity <= minimumQuantity) return "low_stock";
  return "in_stock";
}

export interface InventoryWithIngredient extends InventoryItem {
  ingredient?: import("./ingredients").Ingredient;
}
