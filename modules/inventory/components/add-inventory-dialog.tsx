"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, AlertCircle } from "lucide-react";
import { createInventoryItem, updateInventoryItem } from "@/services/inventory";
import { getIngredients } from "@/services/ingredients";
import type { InventoryItem, Ingredient } from "@/types";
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

const inventoryFormSchema = z.object({
  ingredient_id: z.string().min(1, "Please select an ingredient"),
  quantity: z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .min(0, "Cannot be negative"),
  minimum_quantity: z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .min(0, "Cannot be negative"),
  location: z.string().optional(),
});

type InventoryFormValues = z.infer<typeof inventoryFormSchema>;

interface AddInventoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (item: InventoryItem) => void;
  onUpdated?: (item: InventoryItem) => void;
  editItem?: InventoryItem;
}

export function AddInventoryDialog({
  open,
  onOpenChange,
  onCreated,
  onUpdated,
  editItem,
}: AddInventoryDialogProps) {
  const { t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loadingIngredients, setLoadingIngredients] = useState(false);
  const isEditing = !!editItem;

  const form = useForm<InventoryFormValues>({
    resolver: zodResolver(inventoryFormSchema),
    defaultValues: { ingredient_id: "", quantity: 0, minimum_quantity: 0, location: "" },
  });

  useEffect(() => {
    if (!open) return;
    setLoadingIngredients(true);
    getIngredients()
      .then(setIngredients)
      .catch((err) => {
        console.error("[AddInventoryDialog] Failed to load ingredients:", err);
        toast.error("Failed to load ingredients list.");
      })
      .finally(() => setLoadingIngredients(false));
  }, [open]);

  useEffect(() => {
    if (open) {
      form.reset(
        isEditing
          ? {
              ingredient_id: editItem.ingredient_id,
              quantity: editItem.quantity,
              minimum_quantity: editItem.minimum_quantity,
              location: editItem.location ?? "",
            }
          : { ingredient_id: "", quantity: 0, minimum_quantity: 0, location: "" }
      );
    }
  }, [open, editItem, isEditing, form]);

  async function onSubmit(values: InventoryFormValues) {
    console.log("[AddInventoryDialog] onSubmit", isEditing ? "(edit)" : "(create)", values);
    setSubmitting(true);
    try {
      if (isEditing) {
        const updated = await updateInventoryItem(editItem.id, {
          quantity: values.quantity,
          minimum_quantity: values.minimum_quantity,
          location: values.location || null,
        });
        toast.success("Inventory item updated!");
        onUpdated?.(updated);
      } else {
        const created = await createInventoryItem({
          ingredient_id: values.ingredient_id,
          quantity: values.quantity,
          minimum_quantity: values.minimum_quantity,
          location: values.location || null,
          last_restocked_at: new Date().toISOString(),
        });
        console.log("[AddInventoryDialog] Inventory item created:", created);
        toast.success("Inventory item added!");
        onCreated?.(created);
      }
      form.reset();
    } catch (err) {
      console.error("[AddInventoryDialog] Error:", err);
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
            {isEditing ? t("inventory.dialogEditTitle") : t("inventory.dialogAddTitle")}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t("inventory.dialogEditDescription") : t("inventory.dialogAddDescription")}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            {/* Ingredient */}
            <FormField
              control={form.control}
              name="ingredient_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("inventory.fieldIngredient")} *</FormLabel>
                  <FormControl>
                    <select
                      {...field}
                      disabled={loadingIngredients}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">
                        {loadingIngredients
                          ? t("inventory.loadingIngredients")
                          : t("inventory.fieldIngredientPlaceholder")}
                      </option>
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} ({ing.unit})
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  {ingredients.length === 0 && !loadingIngredients && (
                    <FormDescription className="flex items-center gap-1 text-amber-600">
                      <AlertCircle className="h-3 w-3" />
                      {t("inventory.noIngredients")}
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Quantity & Minimum */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("inventory.fieldQuantity")} *</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="0.01" placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="minimum_quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("inventory.fieldMinQuantity")} *</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="0.01" placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Location */}
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("inventory.fieldLocation")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("inventory.fieldLocationPlaceholder")} {...field} />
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
              <Button type="submit" disabled={submitting || loadingIngredients}>
                {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {submitting ? t("common.saving") : isEditing ? t("common.saveChanges") : t("inventory.addButton")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
