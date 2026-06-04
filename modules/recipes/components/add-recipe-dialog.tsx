"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, AlertCircle } from "lucide-react";
import { createRecipe, updateRecipe } from "@/services/recipes";
import { getSweets } from "@/services/sweets";
import type { Recipe, Sweet } from "@/types";
import { useLanguage } from "@/lib/i18n/context";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const recipeFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  sweet_id: z.string().min(1, "Please select a sweet"),
  yield: z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .int("Must be a whole number")
    .positive("Must be positive"),
  instructions: z.string().optional(),
});

type RecipeFormValues = z.infer<typeof recipeFormSchema>;

interface AddRecipeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (recipe: Recipe) => void;
  onUpdated?: (recipe: Recipe) => void;
  editItem?: Recipe;
}

export function AddRecipeDialog({
  open,
  onOpenChange,
  onCreated,
  onUpdated,
  editItem,
}: AddRecipeDialogProps) {
  const { t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [sweets, setSweets] = useState<Sweet[]>([]);
  const [loadingSweets, setLoadingSweets] = useState(false);
  const isEditing = !!editItem;

  const form = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: { name: "", sweet_id: "", yield: 1, instructions: "" },
  });

  useEffect(() => {
    if (!open) return;
    setLoadingSweets(true);
    getSweets()
      .then(setSweets)
      .catch((err) => {
        console.error("[AddRecipeDialog] Failed to load sweets:", err);
        toast.error("Failed to load sweets list.");
      })
      .finally(() => setLoadingSweets(false));
  }, [open]);

  useEffect(() => {
    if (open) {
      form.reset(
        isEditing
          ? {
              name: editItem.name,
              sweet_id: editItem.sweet_id,
              yield: editItem.yield,
              instructions: editItem.instructions ?? "",
            }
          : { name: "", sweet_id: "", yield: 1, instructions: "" }
      );
    }
  }, [open, editItem, isEditing, form]);

  async function onSubmit(values: RecipeFormValues) {
    console.log("[AddRecipeDialog] onSubmit", isEditing ? "(edit)" : "(create)", values);
    setSubmitting(true);
    try {
      if (isEditing) {
        const updated = await updateRecipe(editItem.id, {
          name: values.name,
          sweet_id: values.sweet_id,
          yield: values.yield,
          instructions: values.instructions || null,
        });
        toast.success(`Recipe "${updated.name}" updated!`);
        onUpdated?.(updated);
      } else {
        const created = await createRecipe({
          name: values.name,
          sweet_id: values.sweet_id,
          yield: values.yield,
          instructions: values.instructions || null,
          is_active: true,
        });
        console.log("[AddRecipeDialog] Recipe created:", created);
        toast.success(`Recipe "${created.name}" created!`);
        onCreated?.(created);
      }
      form.reset();
    } catch (err) {
      console.error("[AddRecipeDialog] Error:", err);
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) form.reset();
    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t("recipes.dialogEditTitle") : t("recipes.dialogAddTitle")}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t("recipes.dialogEditDescription") : t("recipes.dialogAddDescription")}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            {/* Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("recipes.fieldName")} *</FormLabel>
                  <FormControl>
                    <Input placeholder={t("recipes.fieldNamePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Sweet */}
            <FormField
              control={form.control}
              name="sweet_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("recipes.fieldSweet")} *</FormLabel>
                  <FormControl>
                    <select
                      {...field}
                      disabled={loadingSweets}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">
                        {loadingSweets ? t("recipes.loadingSweets") : t("recipes.fieldSweetPlaceholder")}
                      </option>
                      {sweets.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  {sweets.length === 0 && !loadingSweets && (
                    <FormDescription className="flex items-center gap-1 text-amber-600">
                      <AlertCircle className="h-3 w-3" />
                      {t("recipes.noSweets")}
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Yield */}
            <FormField
              control={form.control}
              name="yield"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("recipes.fieldYield")} *</FormLabel>
                  <FormControl>
                    <Input type="number" min="1" placeholder="12" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Instructions */}
            <FormField
              control={form.control}
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("recipes.fieldInstructions")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("recipes.fieldInstructionsPlaceholder")}
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={submitting}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={submitting || loadingSweets}>
                {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {submitting ? t("common.saving") : isEditing ? t("common.saveChanges") : t("recipes.addButton")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
