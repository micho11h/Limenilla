"use client";

import { Pin, PinOff, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import type { Note } from "../types";
import { NOTE_COLOR_CLASSES, NOTE_PRIORITY_CLASSES } from "../types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface NoteCardProps {
  note: Note;
  canEdit: boolean;
  canDelete: boolean;
  canPin: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}

function timeAgo(iso: string, locale: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return locale === "ar" ? "الآن" : "just now";
  if (mins < 60) return locale === "ar" ? `منذ ${mins} د` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return locale === "ar" ? `منذ ${hrs} س` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7)  return locale === "ar" ? `منذ ${days} أيام` : `${days}d ago`;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", { dateStyle: "medium" }).format(new Date(iso));
}

function stripMarkdown(text: string): string {
  return text
    .replace(/#{1,3} /g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^[-*] /gm, "");
}

export function NoteCard({ note, canEdit, canDelete, canPin, onEdit, onDelete, onTogglePin }: NoteCardProps) {
  const { t, locale } = useLanguage();
  const colorCls = NOTE_COLOR_CLASSES[note.color];
  const priorityCls = NOTE_PRIORITY_CLASSES[note.priority];
  const preview = stripMarkdown(note.content).slice(0, 140);

  return (
    <div
      className={cn(
        "group relative flex flex-col rounded-xl border p-4 transition-all hover:shadow-md",
        colorCls.card, colorCls.border,
        note.pinned && "ring-1 ring-primary/20"
      )}
    >
      {/* Pinned indicator */}
      {note.pinned && (
        <span className="absolute end-3 top-3 text-primary opacity-70">
          <Pin className="h-3.5 w-3.5 fill-current" />
        </span>
      )}

      {/* Header */}
      <div className="flex items-start gap-2 pe-5">
        <h3 className="flex-1 text-sm font-semibold leading-tight line-clamp-2">{note.title}</h3>
      </div>

      {/* Badges */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold", priorityCls)}>
          {t(`notes.priority_${note.priority}`)}
        </span>
        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">
          {note.category}
        </span>
        {note.is_draft && (
          <span className="inline-flex items-center rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-500 dark:text-zinc-400">
            {t("notes.draft")}
          </span>
        )}
      </div>

      {/* Content preview */}
      <p className="mt-2.5 flex-1 text-xs text-muted-foreground line-clamp-3 leading-relaxed">
        {preview}{note.content.length > 140 && "…"}
      </p>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted-foreground truncate">{note.created_by_name}</p>
          <p className="text-[10px] text-muted-foreground/70">{timeAgo(note.updated_at, locale)}</p>
        </div>

        {/* Actions — visible on hover */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {canPin && (
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" title={note.pinned ? t("notes.unpin") : t("notes.pin")} onClick={onTogglePin}>
              {note.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            </Button>
          )}
          {canEdit && (
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" title={t("notes.edit")} onClick={onEdit}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
          {canDelete && (
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" title={t("notes.delete")} onClick={onDelete}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── List view row ─────────────────────────────────────────────────────────────

export function NoteListRow({ note, canEdit, canDelete, canPin, onEdit, onDelete, onTogglePin }: NoteCardProps) {
  const { t, locale } = useLanguage();
  const priorityCls = NOTE_PRIORITY_CLASSES[note.priority];
  const colorDot = NOTE_COLOR_CLASSES[note.color].dot;

  return (
    <div className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-3 hover:bg-muted/40 hover:border-border transition-all">
      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", colorDot)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-medium truncate max-w-[240px] sm:max-w-none">{note.title}</p>
          {note.pinned && <Pin className="h-3 w-3 text-primary fill-current shrink-0" />}
        </div>
        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{stripMarkdown(note.content).slice(0, 100)}</p>
      </div>
      <div className="hidden sm:flex items-center gap-2 shrink-0">
        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", priorityCls)}>{t(`notes.priority_${note.priority}`)}</span>
        <span className="rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">{note.category}</span>
        <span className="text-[11px] text-muted-foreground w-24 text-end">{timeAgo(note.updated_at, locale)}</span>
      </div>
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        {canPin && (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" onClick={onTogglePin}>
            {note.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          </Button>
        )}
        {canEdit && (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        )}
        {canDelete && (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
