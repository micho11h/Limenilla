import { createClient } from "@/lib/supabase/client";
import type { Note, CreateNoteInput, UpdateNoteInput } from "../types";
import { authService } from "@/modules/auth/services";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

export const noteService = {
  async init(): Promise<void> { /* no-op: Supabase is always ready */ },

  async getAll(): Promise<Note[]> {
    const { data, error } = await q()
      .from("notes").select("*").order("pinned", { ascending: false }).order("updated_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async getDraft(): Promise<Note | null> {
    const { data } = await q().from("notes").select("*").eq("is_draft", true).limit(1).maybeSingle();
    return data ?? null;
  },

  async saveDraft(input: CreateNoteInput): Promise<Note> {
    const session = authService.getSession();
    const { data, error } = await q().from("notes").upsert({
      ...input, is_draft: true,
      created_by: session?.user.id ?? null,
      created_by_name: session?.user.full_name ?? "Unknown",
    }).select().single();
    if (error) throw error;
    return data;
  },

  async create(input: CreateNoteInput): Promise<Note> {
    const session = authService.getSession();
    const { data, error } = await q().from("notes").insert({
      ...input, is_draft: false,
      created_by: session?.user.id ?? null,
      created_by_name: session?.user.full_name ?? "Unknown",
    }).select().single();
    if (error) throw error;
    return data;
  },

  async update(id: string, input: UpdateNoteInput): Promise<Note> {
    const session = authService.getSession();
    const { data, error } = await q().from("notes").update({
      ...input, updated_at: new Date().toISOString(),
      last_edited_by: session?.user.id ?? null,
      last_edited_by_name: session?.user.full_name ?? "Unknown",
    }).eq("id", id).select().single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await q().from("notes").delete().eq("id", id);
    if (error) throw error;
  },

  async togglePin(id: string, pinned: boolean): Promise<Note> {
    const { data, error } = await q()
      .from("notes").update({ pinned, updated_at: new Date().toISOString() }).eq("id", id).select().single();
    if (error) throw error;
    return data;
  },

  async loadDraft(): Promise<Note | null> {
    const { data } = await q().from("notes").select("*").eq("is_draft", true).limit(1).maybeSingle();
    return data ?? null;
  },

  async clearDraft(): Promise<void> {
    await q().from("notes").delete().eq("is_draft", true);
  },
};
