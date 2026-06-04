"use client";

import { useState, useMemo } from "react";
import { Plus, Search, LayoutGrid, List, StickyNote, Pin, Clock } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { useNotes } from "../hooks/use-notes";
import { NoteFormDialog } from "./note-form-dialog";
import { NoteCard, NoteListRow } from "./note-card";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NOTE_CATEGORIES, NOTE_PRIORITIES } from "../types";
import type { Note, NotePriority, NoteFormValues } from "../types";

type ViewMode = "grid" | "list";

// ─── Stats strip ─────────────────────────────────────────────────────────────
function NotesStats({ total, pinned, mine }: { total: number; pinned: number; mine: number }) {
  const { t } = useLanguage();
  const items = [
    { label: t("notes.totalNotes"), value: total, icon: StickyNote, color: "text-primary bg-primary/10" },
    { label: t("notes.pinnedNotes"), value: pinned, icon: Pin,        color: "text-amber-600 bg-amber-100 dark:bg-amber-950/40 dark:text-amber-400" },
    { label: t("notes.myNotes"),     value: mine,  icon: Clock,       color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400" },
  ];
  return (
    <div className="grid grid-cols-3 gap-3">
      {items.map(({ label, value, icon: Icon, color }) => (
        <div key={label} className="flex items-center gap-3 rounded-xl border bg-card p-4">
          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", color)}>
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Filter bar ───────────────────────────────────────────────────────────────
interface FiltersProps {
  search: string; onSearch: (v: string) => void;
  category: string; onCategory: (v: string) => void;
  priority: string; onPriority: (v: string) => void;
  pinnedOnly: boolean; onPinnedOnly: () => void;
  view: ViewMode; onView: (v: ViewMode) => void;
}
function FilterBar({ search, onSearch, category, onCategory, priority, onPriority, pinnedOnly, onPinnedOnly, view, onView }: FiltersProps) {
  const { t } = useLanguage();
  const SEL = "h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer";
  return (
    <div className="flex flex-wrap gap-2 items-center">
      <div className="relative flex-1 min-w-[180px]">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={t("notes.searchPlaceholder")} className="ps-9 h-9" />
      </div>
      <select value={category} onChange={(e) => onCategory(e.target.value)} className={SEL}>
        <option value="all">{t("notes.allCategories")}</option>
        {NOTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <select value={priority} onChange={(e) => onPriority(e.target.value)} className={SEL}>
        <option value="all">{t("notes.allPriorities")}</option>
        {NOTE_PRIORITIES.map((p) => <option key={p} value={p}>{t(`notes.priority_${p}`)}</option>)}
      </select>
      <button onClick={onPinnedOnly}
        className={cn("inline-flex items-center gap-1.5 rounded-md border px-3 h-9 text-sm font-medium transition-colors", pinnedOnly ? "bg-primary text-primary-foreground border-primary" : "border-input text-muted-foreground hover:bg-muted")}>
        <Pin className="h-3.5 w-3.5" />{t("notes.pinnedOnly")}
      </button>
      <div className="flex rounded-md border overflow-hidden ms-auto">
        <button onClick={() => onView("grid")} className={cn("px-2.5 py-1.5 transition-colors", view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
          <LayoutGrid className="h-4 w-4" />
        </button>
        <button onClick={() => onView("list")} className={cn("px-2.5 py-1.5 transition-colors", view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
          <List className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState({ filtered, onAdd }: { filtered: boolean; onAdd: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-20 text-center">
      <StickyNote className="h-12 w-12 text-muted-foreground/30" />
      <div>
        <p className="font-medium text-muted-foreground">{filtered ? t("notes.noNotesFiltered") : t("notes.noNotes")}</p>
        <p className="mt-1 text-xs text-muted-foreground/70">{filtered ? t("notes.noNotesFilteredDescription") : t("notes.noNotesDescription")}</p>
      </div>
      {!filtered && (
        <Button size="sm" variant="outline" onClick={onAdd} className="mt-1">
          <Plus className="me-1.5 h-3.5 w-3.5" />{t("notes.addNote")}
        </Button>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function NotesClient() {
  const { t } = useLanguage();
  const { user, isManager } = useAuth();
  const { notes, loading, create, update, remove, togglePin } = useNotes();

  // State
  const [view, setView] = useState<ViewMode>("grid");
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editNote, setEditNote] = useState<Note | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<Note | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // ── Derived values ──────────────────────────────────────────────────────────
  const q = search.toLowerCase();

  const filtered = useMemo(() =>
    notes
      .filter((n) => !pinnedOnly || n.pinned)
      .filter((n) => filterCategory === "all" || n.category === filterCategory)
      .filter((n) => filterPriority === "all" || n.priority === (filterPriority as NotePriority))
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.created_by_name.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      }),
    [notes, pinnedOnly, filterCategory, filterPriority, q]
  );

  const recentlyEdited = useMemo(() =>
    notes
      .filter((n) => n.last_edited_by === user?.id || (n.created_by === user?.id && n.last_edited_by === undefined))
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 3),
    [notes, user?.id]
  );

  const isFiltered = !!(q || filterCategory !== "all" || filterPriority !== "all" || pinnedOnly);
  const myNotesCount = notes.filter((n) => n.created_by === user?.id).length;

  // ── Permissions helpers ─────────────────────────────────────────────────────
  function canEditNote(note: Note) { return isManager || note.created_by === user?.id; }

  // ── Handlers ────────────────────────────────────────────────────────────────
  async function handleSubmit(values: NoteFormValues) {
    setSubmitting(true);
    try {
      if (editNote) {
        update(editNote.id, values, user?.id ?? "", user?.full_name ?? "", isManager);
        toast.success(t("notes.noteUpdated"));
        setEditNote(undefined);
      } else {
        create({ ...values, created_by: user?.id ?? "", created_by_name: user?.full_name ?? "" });
        toast.success(t("notes.noteAdded"));
        setAddOpen(false);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    await remove(deleteTarget.id);
    toast.success(t("notes.noteDeleted"));
    setDeleting(false);
    setDeleteTarget(undefined);
  }

  async function handleTogglePin(note: Note) {
    try {
      const updated = await togglePin(note.id);
      toast.success(updated.pinned ? t("notes.notePinned") : t("notes.noteUnpinned"));
    } catch { toast.error("Error"); }
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <PageContainer>
      <PageHeader
        title={t("notes.title")}
        description={t("notes.description")}
        action={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="me-2 h-4 w-4" />{t("notes.addNote")}
          </Button>
        }
      />

      {/* Stats */}
      <NotesStats total={notes.length} pinned={notes.filter((n) => n.pinned).length} mine={myNotesCount} />

      {/* Filter bar */}
      <FilterBar
        search={search} onSearch={setSearch}
        category={filterCategory} onCategory={setFilterCategory}
        priority={filterPriority} onPriority={setFilterPriority}
        pinnedOnly={pinnedOnly} onPinnedOnly={() => setPinnedOnly((v) => !v)}
        view={view} onView={setView}
      />

      {/* Recently edited by me */}
      {!isFiltered && recentlyEdited.length > 0 && (
        <div className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Clock className="h-4 w-4" />{t("notes.recentSection")}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recentlyEdited.map((note) => (
              <NoteCard
                key={note.id} note={note}
                canEdit={canEditNote(note)} canDelete={isManager} canPin={isManager}
                onEdit={() => setEditNote(note)}
                onDelete={() => setDeleteTarget(note)}
                onTogglePin={() => handleTogglePin(note)}
              />
            ))}
          </div>
          <div className="border-t pt-2" />
        </div>
      )}

      {/* Main notes */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-44 rounded-xl border bg-muted/30 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState filtered={isFiltered} onAdd={() => setAddOpen(true)} />
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map((note) => (
            <NoteCard
              key={note.id} note={note}
              canEdit={canEditNote(note)} canDelete={isManager} canPin={isManager}
              onEdit={() => setEditNote(note)}
              onDelete={() => setDeleteTarget(note)}
              onTogglePin={() => handleTogglePin(note)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-card divide-y overflow-hidden">
          {filtered.map((note) => (
            <NoteListRow
              key={note.id} note={note}
              canEdit={canEditNote(note)} canDelete={isManager} canPin={isManager}
              onEdit={() => setEditNote(note)}
              onDelete={() => setDeleteTarget(note)}
              onTogglePin={() => handleTogglePin(note)}
            />
          ))}
        </div>
      )}

      {/* Add dialog */}
      <NoteFormDialog
        open={addOpen} onOpenChange={setAddOpen}
        isManager={isManager} onSubmit={handleSubmit} submitting={submitting}
      />

      {/* Edit dialog */}
      <NoteFormDialog
        open={!!editNote} onOpenChange={(v) => { if (!v) setEditNote(undefined); }}
        editTarget={editNote} isManager={isManager} onSubmit={handleSubmit} submitting={submitting}
      />

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(undefined); }}
        title={t("notes.deleteTitle")}
        description={t("notes.deleteDescription")}
        loading={deleting} onConfirm={handleDelete}
      />
    </PageContainer>
  );
}
