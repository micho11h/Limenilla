"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Package } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useSaleProducts } from "../hooks/use-sale-products";
import { AddSaleProductDialog } from "./add-sale-product-dialog";
import type { SaleProduct } from "../types";
import { CATEGORY_EMOJI } from "../types";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function SalesProductsClient() {
  const { t } = useLanguage();
  const { products, create, update, remove } = useSaleProducts();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SaleProduct | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<SaleProduct | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  function openAdd() { setEditTarget(undefined); setDialogOpen(true); }
  function openEdit(p: SaleProduct) { setEditTarget(p); setDialogOpen(true); }

  async function handleSubmit(values: Parameters<typeof create>[0]) {
    setSubmitting(true);
    try {
      if (editTarget) {
        await update(editTarget.id, values);
        toast.success(t("sales.productUpdated"));
      } else {
        await create(values);
        toast.success(t("sales.productAdded"));
      }
      setDialogOpen(false);
    } catch (err) {
      console.error("[SalesProductsClient] Failed to save product:", err);
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await remove(deleteTarget.id);
      toast.success(t("sales.productDeleted"));
      setDeleteTarget(undefined);
    } catch (err) {
      console.error("[SalesProductsClient] Failed to delete product:", err);
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title={t("sales.productsTitle")}
        description={t("sales.productsDescription")}
        action={<Button onClick={openAdd}><Plus className="me-2 h-4 w-4" />{t("sales.addProduct")}</Button>}
      />

      {/* Search */}
      <div className="relative max-w-sm">
        <Package className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("sales.searchPlaceholder")} className="ps-9" />
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-xs text-muted-foreground uppercase tracking-wide">
              <th className="px-4 py-3 text-start">{t("sales.productName")}</th>
              <th className="px-4 py-3 text-start hidden sm:table-cell">{t("sales.price")}</th>
              <th className="px-4 py-3 text-start hidden md:table-cell">{t("sales.stockQty")}</th>
              <th className="px-4 py-3 text-start">{t("sales.status")}</th>
              <th className="px-4 py-3 text-end">{t("employees.colActions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="py-12 text-center text-muted-foreground text-sm">{t("sales.noProducts")}</td></tr>
            ) : filtered.map((p) => {
              const emoji = CATEGORY_EMOJI[p.category] ?? "🛍️";
              const isOut = p.status === "out_of_stock";
              const isLow = !isOut && p.quantity <= p.min_quantity;
              return (
                <tr key={p.id} className="group hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{emoji}</span>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.category} · {t(`sales.unit_${p.unit}`)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell font-medium tabular-nums">
                    {p.price.toFixed(2)} SAR
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className={cn("tabular-nums", isLow && "text-amber-600 dark:text-amber-400 font-semibold", isOut && "text-destructive font-semibold")}>
                      {p.quantity}
                      {isLow && !isOut && <span className="ms-1 text-xs">⚠️</span>}
                    </span>
                    <span className="text-xs text-muted-foreground ms-1">/ min {p.min_quantity}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={isOut ? "destructive" : isLow ? "outline" : "secondary"}
                      className={cn(!isOut && !isLow && "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800",
                        isLow && "border-amber-400 text-amber-700 dark:text-amber-400")}>
                      {isOut ? t("sales.statusOutOfStock") : isLow ? t("sales.lowStock") : t("sales.statusAvailable")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(p)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <AddSaleProductDialog open={dialogOpen} onOpenChange={setDialogOpen} editTarget={editTarget} onSubmit={handleSubmit} submitting={submitting} />
      <ConfirmDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(undefined); }} title={t("sales.deleteProductTitle")} description={t("sales.deleteProductDescription", { name: deleteTarget?.name ?? "" })} loading={deleting} onConfirm={handleDelete} />
    </PageContainer>
  );
}
