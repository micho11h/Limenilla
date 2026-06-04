"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { createSweet, updateSweet } from "@/services/sweets";
import type { Sweet } from "@/types";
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

const sweetFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().optional(),
  category: z.string().optional(),
  price: z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .positive("Must be positive")
    .optional()
    .or(z.literal("")),
  cost: z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .positive("Must be positive")
    .optional()
    .or(z.literal("")),
});

type SweetFormValues = z.infer<typeof sweetFormSchema>;

const SWEET_CATEGORIES = [
  "chocolate",
  "oriental",
  "french",
  "fudge",
  "caramel",
  "other",
];

interface AddSweetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (sweet: Sweet) => void;
  onUpdated?: (sweet: Sweet) => void;
  editItem?: Sweet;
}

export function AddSweetDialog({
  open,
  onOpenChange,
  onCreated,
  onUpdated,
  editItem,
}: AddSweetDialogProps) {
  const { t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const isEditing = !!editItem;

  const form = useForm<SweetFormValues>({
    resolver: zodResolver(sweetFormSchema),
    defaultValues: { name: "", description: "", category: "", price: "", cost: "" },
  });

  useEffect(() => {
    if (open) {
      form.reset(
        isEditing
          ? {
              name: editItem.name,
              description: editItem.description ?? "",
              category: editItem.category ?? "",
              price: editItem.price ?? "",
              cost: editItem.cost ?? "",
            }
          : { name: "", description: "", category: "", price: "", cost: "" }
      );
    }
  }, [open, editItem, isEditing, form]);

  async function onSubmit(values: SweetFormValues) {
    console.log("[AddSweetDialog] onSubmit", isEditing ? "(edit)" : "(create)", values);
    setSubmitting(true);
    try {
      const price = values.price !== "" && values.price !== undefined ? Number(values.price) : null;
      const cost = values.cost !== "" && values.cost !== undefined ? Number(values.cost) : null;

      if (isEditing) {
        const updated = await updateSweet(editItem.id, {
          name: values.name,
          description: values.description || null,
          category: values.category || null,
          price,
          cost,
        });
        console.log("[AddSweetDialog] Sweet updated:", updated);
        toast.success(`"${updated.name}" updated!`);
        onUpdated?.(updated);
      } else {
        const created = await createSweet({
          name: values.name,
          description: values.description || null,
          category: values.category || null,
          price,
          cost,
          image_url: null,
          is_active: true,
        });
        console.log("[AddSweetDialog] Sweet created:", created);
        toast.success(`"${created.name}" added to your sweets catalog!`);
        onCreated?.(created);
      }
      form.reset();
    } catch (err) {
      console.error("[AddSweetDialog] Error:", err);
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
            {isEditing ? t("sweets.dialogEditTitle") : t("sweets.dialogAddTitle")}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t("sweets.dialogEditDescription") : t("sweets.dialogAddDescription")}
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
                  <FormLabel>{t("sweets.fieldName")} *</FormLabel>
                  <FormControl>
                    <Input placeholder={t("sweets.fieldNamePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Category */}
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("sweets.fieldCategory")}</FormLabel>
                  <FormControl>
                    <select
                      {...field}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">{t("sweets.fieldCategoryPlaceholder")}</option>
                      {SWEET_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {t(`sweets.categories.${cat}`)}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Price & Cost */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("sweets.fieldPrice")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder={t("sweets.fieldPricePlaceholder")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cost"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("sweets.fieldCost")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder={t("sweets.fieldCostPlaceholder")}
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
                  <FormLabel>{t("sweets.fieldDescription")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("sweets.fieldDescriptionPlaceholder")}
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
                {submitting
                  ? t("common.saving")
                  : isEditing
                  ? t("common.saveChanges")
                  : t("sweets.addButton")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
