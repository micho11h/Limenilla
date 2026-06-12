import { createClient } from "@/lib/supabase/client";
import type { InventoryItem, InventoryInsert, InventoryUpdate } from "@/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

export async function getInventory(): Promise<InventoryItem[]> {
  const { data, error } = await q()
    .from("inventory")
    .select("*, ingredient:ingredients(name, unit, cost_per_unit)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as InventoryItem[];
}

export async function getInventoryById(id: string): Promise<InventoryItem | null> {
  const { data, error } = await q()
    .from("inventory").select("*, ingredient:ingredients(name, unit, cost_per_unit)").eq("id", id).single();
  if (error) throw new Error(error.message);
  return data as InventoryItem | null;
}

export async function createInventoryItem(item: InventoryInsert): Promise<InventoryItem> {
  const { data, error } = await q().from("inventory").insert(item).select().single();
  if (error) throw new Error(error.message);
  return data as InventoryItem;
}

export async function updateInventoryItem(id: string, item: InventoryUpdate): Promise<InventoryItem> {
  const { data, error } = await q().from("inventory").update(item).eq("id", id).select().single();
  if (error) throw new Error(error.message);
  return data as InventoryItem;
}

export async function deleteInventoryItem(id: string): Promise<void> {
  const { error } = await q().from("inventory").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
