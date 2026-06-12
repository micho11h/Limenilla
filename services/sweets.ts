import { createClient } from "@/lib/supabase/client";
import type { Sweet, SweetInsert, SweetUpdate } from "@/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

export async function getSweets(): Promise<Sweet[]> {
  const { data, error } = await q().from("sweets").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Sweet[];
}

export async function getSweetById(id: string): Promise<Sweet | null> {
  const { data, error } = await q().from("sweets").select("*").eq("id", id).single();
  if (error) throw new Error(error.message);
  return data as Sweet | null;
}

export async function createSweet(sweet: SweetInsert): Promise<Sweet> {
  const { data, error } = await q().from("sweets").insert(sweet).select().single();
  if (error) throw new Error(error.message);
  return data as Sweet;
}

export async function updateSweet(id: string, sweet: SweetUpdate): Promise<Sweet> {
  const { data, error } = await q().from("sweets").update(sweet).eq("id", id).select().single();
  if (error) throw new Error(error.message);
  return data as Sweet;
}

export async function deleteSweet(id: string): Promise<void> {
  const { error } = await q().from("sweets").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
