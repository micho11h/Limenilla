export type NotePriority = "low" | "medium" | "high";
export type NoteColor = "default" | "yellow" | "green" | "blue" | "pink" | "purple";

export const NOTE_PRIORITIES: NotePriority[] = ["low", "medium", "high"];
export const NOTE_COLORS: NoteColor[] = ["default", "yellow", "green", "blue", "pink", "purple"];

export const NOTE_CATEGORIES = [
  "General",
  "Tasks",
  "Ideas",
  "Reminder",
  "Important",
  "Personal",
  "Team",
] as const;

export const NOTE_COLOR_CLASSES: Record<NoteColor, { card: string; border: string; dot: string }> = {
  default: { card: "",                                                    border: "border-border",          dot: "bg-zinc-400" },
  yellow:  { card: "bg-amber-50/70 dark:bg-amber-950/20",                border: "border-amber-300/70 dark:border-amber-700/50",  dot: "bg-amber-400" },
  green:   { card: "bg-emerald-50/70 dark:bg-emerald-950/20",            border: "border-emerald-300/70 dark:border-emerald-700/50", dot: "bg-emerald-500" },
  blue:    { card: "bg-blue-50/70 dark:bg-blue-950/20",                  border: "border-blue-300/70 dark:border-blue-700/50",    dot: "bg-blue-500" },
  pink:    { card: "bg-pink-50/70 dark:bg-pink-950/20",                  border: "border-pink-300/70 dark:border-pink-700/50",    dot: "bg-pink-400" },
  purple:  { card: "bg-purple-50/70 dark:bg-purple-950/20",              border: "border-purple-300/70 dark:border-purple-700/50", dot: "bg-purple-500" },
};

export const NOTE_PRIORITY_CLASSES: Record<NotePriority, string> = {
  low:    "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  medium: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400",
  high:   "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400",
};

export interface Note {
  id: string;
  title: string;
  content: string;
  created_by: string;
  created_by_name: string;
  last_edited_by?: string;
  last_edited_by_name?: string;
  created_at: string;
  updated_at: string;
  priority: NotePriority;
  category: string;
  pinned: boolean;
  color: NoteColor;
  is_draft: boolean;
}

export type CreateNoteInput = Omit<Note, "id" | "created_at" | "updated_at">;
export type UpdateNoteInput = Partial<
  Omit<CreateNoteInput, "created_by" | "created_by_name">
>;

/** Values emitted by NoteFormDialog — no created_by/created_by_name yet */
export type NoteFormValues = Omit<CreateNoteInput, "created_by" | "created_by_name" | "last_edited_by" | "last_edited_by_name">;
