"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Eye, Pencil, Save } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { noteService } from "../services";
import { NOTE_PRIORITIES, NOTE_COLORS, NOTE_CATEGORIES, NOTE_COLOR_CLASSES } from "../types";
import type { Note, NoteColor, NoteFormValues } from "../types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";

// ─── Minimal Markdown renderer ────────────────────────────────────────────────
function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*"))   return <em key={i}>{p.slice(1, -1)}</em>;
    if (p.startsWith("`") && p.endsWith("`"))   return <code key={i} className="bg-muted rounded px-1 text-xs font-mono">{p.slice(1, -1)}</code>;
    return p;
  });
}

export function MdPreview({ content, className }: { content: string; className?: string }) {
  const lines = content.split("\n");
  return (
    <div className={cn("space-y-1 text-sm leading-relaxed", className)}>
      {lines.map((line, i) => {
        if (line.startsWith("# "))   return <h1 key={i} className="text-xl font-bold mt-3 first:mt-0">{renderInline(line.slice(2))}</h1>;
        if (line.startsWith("## "))  return <h2 key={i} className="text-lg font-semibold mt-2 first:mt-0">{renderInline(line.slice(3))}</h2>;
        if (line.startsWith("### ")) return <h3 key={i} className="text-base font-semibold mt-1 first:mt-0">{renderInline(line.slice(4))}</h3>;
        if (line.startsWith("- ") || line.startsWith("* ")) return <li key={i} className="ms-4 list-disc">{renderInline(line.slice(2))}</li>;
        if (line === "") return <div key={i} className="h-2" />;
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

// ─── Schema ───────────────────────────────────────────────────────────────────
const schema = z.object({
  title:    z.string().min(1, "Title required"),
  content:  z.string().min(1, "Content required"),
  priority: z.enum(["low", "medium", "high"]),
  category: z.string().min(1),
  color:    z.enum(["default", "yellow", "green", "blue", "pink", "purple"]),
  pinned:   z.boolean(),
  is_draft: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

const SEL = "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editTarget?: Note;
  isManager?: boolean;
  onSubmit: (values: NoteFormValues) => Promise<void>;
  submitting: boolean;
}

export function NoteFormDialog({ open, onOpenChange, editTarget, isManager, onSubmit, submitting }: Props) {
  const { t } = useLanguage();
  const isEditing = !!editTarget;
  const [preview, setPreview] = useState(false);
  const [draftBanner, setDraftBanner] = useState(false);
  const [draftSavedTick, setDraftSavedTick] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", content: "", priority: "medium", category: "General", color: "default", pinned: false, is_draft: false },
  });

  // ── Open/reset ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    setPreview(false);
    if (isEditing && editTarget) {
      form.reset({
        title: editTarget.title, content: editTarget.content, priority: editTarget.priority,
        category: editTarget.category, color: editTarget.color, pinned: editTarget.pinned, is_draft: editTarget.is_draft,
      });
      setDraftBanner(false);
    } else {
      noteService.loadDraft().then(draft => {
        if (draft?.title || draft?.content) setDraftBanner(true);
      }).catch(() => {});
      form.reset({ title: "", content: "", priority: "medium", category: "General", color: "default", pinned: false, is_draft: false });
    }
  }, [open, editTarget, isEditing, form]);

  // ── Auto-save draft ────────────────────────────────────────────────────────
  const watchedValues = form.watch();
  const flashSaved = useCallback(() => {
    setDraftSavedTick(true);
    setTimeout(() => setDraftSavedTick(false), 1800);
  }, []);

  useEffect(() => {
    if (isEditing || !open || draftBanner) return;
    const { title, content, priority, category, color } = watchedValues;
    if (!title && !content) return;
    const timer = setTimeout(() => {
      noteService.saveDraft({ title, content, priority, category, color, created_by: "", created_by_name: "", pinned: false, is_draft: true }).catch(() => {});
      flashSaved();
    }, 800);
    return () => clearTimeout(timer);
  }, [watchedValues, isEditing, open, draftBanner, flashSaved]);

  function restoreDraft() {
    noteService.loadDraft().then(draft => {
      if (draft) {
        form.reset({
          title:    draft.title    ?? "",
          content:  draft.content  ?? "",
          priority: draft.priority ?? "medium",
          category: draft.category ?? "General",
          color:    draft.color    ?? "default",
          pinned: false, is_draft: false,
        });
      }
    }).catch(() => {});
    setDraftBanner(false);
  }

  function discardDraft() {
    noteService.clearDraft().catch(() => {});
    setDraftBanner(false);
  }

  async function handleSubmit(values: FormValues) {
    await onSubmit(values);
    if (!isEditing) noteService.clearDraft().catch(() => {});
  }

  const contentValue = form.watch("content");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[92vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>{isEditing ? t("notes.editNote") : t("notes.addNote")}</DialogTitle>
          <DialogDescription className="sr-only">{isEditing ? t("notes.editNote") : t("notes.addNote")}</DialogDescription>
        </DialogHeader>

        {/* Draft banner */}
        {draftBanner && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700 px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
            <p className="text-sm text-amber-800 dark:text-amber-300 font-medium">{t("notes.hasDraft")}</p>
            <div className="flex gap-2 shrink-0">
              <Button size="sm" variant="outline" className="h-7 text-xs border-amber-400" onClick={restoreDraft}>{t("notes.restoreDraft")}</Button>
              <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground" onClick={discardDraft}>{t("notes.discardDraft")}</Button>
            </div>
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-4 overflow-y-auto flex-1 pe-1" noValidate>
            {/* Title */}
            <FormField control={form.control} name="title" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("notes.noteTitle")}</FormLabel>
                <FormControl><Input placeholder={t("notes.noteTitlePlaceholder")} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {/* Content with Write/Preview toggle */}
            <FormField control={form.control} name="content" render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>{t("notes.content")}</FormLabel>
                  <div className="flex rounded-md border overflow-hidden text-xs">
                    <button type="button" onClick={() => setPreview(false)}
                      className={cn("flex items-center gap-1 px-2.5 py-1 transition-colors", !preview ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                      <Pencil className="h-3 w-3" />{t("notes.tabWrite")}
                    </button>
                    <button type="button" onClick={() => setPreview(true)}
                      className={cn("flex items-center gap-1 px-2.5 py-1 transition-colors", preview ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                      <Eye className="h-3 w-3" />{t("notes.tabPreview")}
                    </button>
                  </div>
                </div>
                <FormControl>
                  {preview
                    ? <div className="min-h-[140px] rounded-md border border-input bg-background p-3 overflow-y-auto">
                        {contentValue ? <MdPreview content={contentValue} /> : <p className="text-muted-foreground text-sm italic">{t("notes.previewEmpty")}</p>}
                      </div>
                    : <Textarea placeholder={t("notes.contentPlaceholder")} rows={6} className="resize-none font-mono text-sm" {...field} />}
                </FormControl>
                <p className="text-[11px] text-muted-foreground">{t("notes.markdownHint")}</p>
                <FormMessage />
              </FormItem>
            )} />

            {/* Priority + Category */}
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="priority" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("notes.priority")}</FormLabel>
                  <FormControl>
                    <select {...field} className={SEL}>
                      {NOTE_PRIORITIES.map((p) => <option key={p} value={p}>{t(`notes.priority_${p}`)}</option>)}
                    </select>
                  </FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="category" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("notes.category")}</FormLabel>
                  <FormControl>
                    <select {...field} className={SEL}>
                      {NOTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </FormControl>
                </FormItem>
              )} />
            </div>

            {/* Color picker */}
            <FormField control={form.control} name="color" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("notes.color")}</FormLabel>
                <div className="flex gap-2 flex-wrap">
                  {NOTE_COLORS.map((c) => {
                    const dot = NOTE_COLOR_CLASSES[c as NoteColor].dot;
                    return (
                      <button key={c} type="button" title={t(`notes.color_${c}`)}
                        onClick={() => field.onChange(c)}
                        className={cn("h-7 w-7 rounded-full border-2 transition-all", dot, field.value === c ? "border-primary scale-110 shadow-md" : "border-transparent hover:scale-105")} />
                    );
                  })}
                </div>
              </FormItem>
            )} />

            {/* Pinned (manager only) */}
            {isManager && (
              <FormField control={form.control} name="pinned" render={({ field }) => (
                <FormItem>
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input type="checkbox" checked={field.value} onChange={field.onChange} className="h-4 w-4 rounded border-input accent-primary" />
                    <span className="text-sm font-medium">{t("notes.pinThisNote")}</span>
                  </label>
                </FormItem>
              )} />
            )}

            <DialogFooter className="pt-2 shrink-0">
              <div className="flex w-full items-center justify-between gap-2">
                <span className={cn("flex items-center gap-1 text-xs text-muted-foreground transition-opacity duration-500", draftSavedTick && !isEditing ? "opacity-100" : "opacity-0")}>
                  <Save className="h-3 w-3" />{t("notes.draftSaved")}
                </span>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>{t("common.cancel")}</Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                    {submitting ? t("common.saving") : isEditing ? t("common.saveChanges") : t("notes.addNote")}
                  </Button>
                </div>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
