"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { createIngredient, updateIngredient } from "@/services/ingredients";
import type { Ingredient } from "@/types";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const ingredientFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  unit: z.string().min(1, "Unit is required"),
  cost_per_unit: z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .positive("Must be positive")
    .optional()
    .or(z.literal("")),
  description: z.string().optional(),
});

type IngredientFormValues = z.infer<typeof ingredientFormSchema>;

const UNITS = ["g", "kg", "ml", "l", "tsp", "tbsp", "cup", "oz", "lb", "piece", "unit"];

interface AddIngredientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (ingredient: Ingredient) => void;
  onUpdated?: (ingredient: Ingredient) => void;
  editItem?: Ingredient;
}

export function AddIngredientDialog({
  open,
  onOpenChange,
  onCreated,
  onUpdated,
  editItem,
}: AddIngredientDialogProps) {
  const { t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const isEditing = !!editItem;

  const form = useForm<IngredientFormValues>({
    resolver: zodResolver(ingredientFormSchema),
    defaultValues: { name: "", unit: "", cost_per_unit: "", description: "" },
  });

  useEffect(() => {
    if (open) {
      form.reset(
        isEditing
          ? {
              name: editItem.name,
              unit: editItem.unit,
              cost_per_unit: editItem.cost_per_unit ?? "",
              description: editItem.description ?? "",
            }
          : { name: "", unit: "", cost_per_unit: "", description: "" }
      );
    }
  }, [open, editItem, isEditing, form]);

  async function onSubmit(values: IngredientFormValues) {
    console.log("[AddIngredientDialog] onSubmit", isEditing ? "(edit)" : "(create)", values);
    setSubmitting(true);
    try {
      const cost_per_unit =
        values.cost_per_unit !== "" && values.cost_per_unit !== undefined
          ? Number(values.cost_per_unit)
          : null;

      if (isEditing) {
        const updated = await updateIngredient(editItem.id, {
          name: values.name,
          unit: values.unit,
          cost_per_unit,
          description: values.description || null,
        });
        toast.success(`"${updated.name}" updated!`);
        onUpdated?.(updated);
      } else {
        const created = await createIngredient({
          name: values.name,
          unit: values.unit,
          cost_per_unit,
          description: values.description || null,
        });
        console.log("[AddIngredientDialog] Ingredient created:", created);
        toast.success(`"${created.name}" added to ingredients!`);
        onCreated?.(created);
      }
      form.reset();
    } catch (err) {
      console.error("[AddIngredientDialog] Error:", err);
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
            {isEditing ? t("ingredients.dialogEditTitle") : t("ingredients.dialogAddTitle")}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t("ingredients.dialogEditDescription") : t("ingredients.dialogAddDescription")}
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
                  <FormLabel>{t("ingredients.fieldName")} *</FormLabel>
                  <FormControl>
                    <Input placeholder={t("ingredients.fieldNamePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Unit + Cost */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("ingredients.fieldUnit")} *</FormLabel>
                    <FormControl>
                      <select
                        {...field}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="">{t("ingredients.fieldUnitPlaceholder")}</option>
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cost_per_unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("ingredients.fieldCostPerUnit")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.001"
                        min="0"
                        placeholder={t("ingredients.fieldCostPerUnitPlaceholder")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("ingredients.fieldDescription")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("ingredients.fieldDescriptionPlaceholder")}
                      rows={3}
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
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {submitting ? t("common.saving") : isEditing ? t("common.saveChanges") : t("ingredients.addButton")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
