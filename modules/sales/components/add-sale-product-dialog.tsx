"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import type { SaleProduct } from "../types";
import { SALE_UNITS, PRODUCT_CATEGORIES } from "../types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";

// ─── Schema ───────────────────────────────────────────────────────────────────
const schema = z.object({
  name:         z.string().min(2, "Name required"),
  category:     z.string().min(1, "Category required"),
  price:        z.coerce.number().positive("Price must be positive"),
  quantity:     z.coerce.number().int().min(0, "Cannot be negative"),
  min_quantity: z.coerce.number().int().min(0, "Cannot be negative"),
  unit:         z.enum(["piece", "box", "tray", "kg"]),
  status:       z.enum(["available", "out_of_stock"]),
  description:  z.string().optional(),
  image_url:    z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editTarget?: SaleProduct;
  onSubmit: (values: FormValues) => Promise<void>;
  submitting: boolean;
}

const selectCls = "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function AddSaleProductDialog({ open, onOpenChange, editTarget, onSubmit, submitting }: Props) {
  const { t } = useLanguage();
  const isEditing = !!editTarget;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", category: "Baklava", price: 0, quantity: 0, min_quantity: 5, unit: "piece", status: "available", description: "", image_url: "" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(isEditing && editTarget
      ? { name: editTarget.name, category: editTarget.category, price: editTarget.price, quantity: editTarget.quantity, min_quantity: editTarget.min_quantity, unit: editTarget.unit, status: editTarget.status, description: editTarget.description ?? "", image_url: editTarget.image_url ?? "" }
      : { name: "", category: "Baklava", price: 0, quantity: 0, min_quantity: 5, unit: "piece", status: "available", description: "", image_url: "" }
    );
  }, [open, editTarget, isEditing, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? t("sales.editProduct") : t("sales.addProduct")}</DialogTitle>
          <DialogDescription>{isEditing ? t("sales.editProductDescription") : t("sales.addProductDescription")}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel>{t("sales.productName")}</FormLabel>
                  <FormControl><Input placeholder="Kunafa Tray" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="category" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("sales.category")}</FormLabel>
                  <FormControl>
                    <select {...field} className={selectCls}>
                      {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </FormControl>
                </FormItem>
              )} />

              <FormField control={form.control} name="unit" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("sales.unit")}</FormLabel>
                  <FormControl>
                    <select {...field} className={selectCls}>
                      {SALE_UNITS.map((u) => <option key={u} value={u}>{t(`sales.unit_${u}`)}</option>)}
                    </select>
                  </FormControl>
                </FormItem>
              )} />

              <FormField control={form.control} name="price" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("sales.price")}</FormLabel>
                  <FormControl><Input type="number" min={0} step={0.01} placeholder="0.00" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="quantity" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("sales.stockQty")}</FormLabel>
                  <FormControl><Input type="number" min={0} placeholder="0" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="min_quantity" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("sales.minQty")}</FormLabel>
                  <FormControl><Input type="number" min={0} placeholder="5" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("sales.status")}</FormLabel>
                  <FormControl>
                    <select {...field} className={selectCls}>
                      <option value="available">{t("sales.statusAvailable")}</option>
                      <option value="out_of_stock">{t("sales.statusOutOfStock")}</option>
                    </select>
                  </FormControl>
                </FormItem>
              )} />

              <FormField control={form.control} name="image_url" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel>{t("sales.imageUrl")} <span className="text-muted-foreground text-xs">({t("common.optional")})</span></FormLabel>
                  <FormControl><Input placeholder="https://..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel>{t("sales.description")} <span className="text-muted-foreground text-xs">({t("common.optional")})</span></FormLabel>
                  <FormControl><Textarea placeholder={t("sales.descriptionPlaceholder")} rows={2} {...field} /></FormControl>
                </FormItem>
              )} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>{t("common.cancel")}</Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {submitting ? t("common.saving") : isEditing ? t("common.saveChanges") : t("sales.addProduct")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
