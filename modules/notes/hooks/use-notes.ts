"use client";

import { useState, useEffect, useCallback } from "react";
import { noteService } from "../services";
import type { Note, CreateNoteInput, UpdateNoteInput } from "../types";

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { setNotes(await noteService.getAll()); }
    catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (data: CreateNoteInput): Promise<Note> => {
    const n = await noteService.create(data);
    await load();
    return n;
  }, [load]);

  const update = useCallback(async (
    id: string,
    data: UpdateNoteInput,
    _editorId: string,
    _editorName: string,
    _isManager: boolean,
  ): Promise<Note> => {
    const n = await noteService.update(id, data);
    await load();
    return n;
  }, [load]);

  const remove = useCallback(async (id: string): Promise<void> => {
    await noteService.delete(id);
    await load();
  }, [load]);

  const togglePin = useCallback(async (id: string): Promise<Note> => {
    const note = notes.find(n => n.id === id);
    const n = await noteService.togglePin(id, !(note?.pinned ?? false));
    await load();
    return n;
  }, [load, notes]);

  return { notes, loading, refresh: load, create, update, remove, togglePin };
}
