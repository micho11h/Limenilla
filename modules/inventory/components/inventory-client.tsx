"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Package2, MapPin, AlertTriangle, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getInventory, deleteInventoryItem } from "@/services/inventory";
import { getIngredients } from "@/services/ingredients";
import { getStockStatus } from "@/types/inventory";
import type { InventoryItem, Ingredient } from "@/types";
import { useLanguage } from "@/lib/i18n/context";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddInventoryDialog } from "./add-inventory-dialog";
import { cn } from "@/lib/utils";

export function InventoryClient() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | undefined>(undefined);
  const [deleting, setDeleting] = useState(false);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [ingredientsMap, setIngredientsMap] = useState<Map<string, Ingredient>>(new Map());
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [invData, ingData] = await Promise.all([getInventory(), getIngredients()]);
      setItems(invData);
      setIngredientsMap(new Map(ingData.map((i) => [i.id, i])));
    } catch (err) {
      console.error("[InventoryClient] Failed to fetch:", err);
      toast.error(t("inventory.pageTitle") + ": load error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  function handleAdd() { setEditItem(undefined); setOpen(true); }
  function handleEdit(item: InventoryItem) { setEditItem(item); setOpen(true); }
  function handleDialogOpenChange(next: boolean) { setOpen(next); if (!next) setEditItem(undefined); }
  function handleCreated(item: InventoryItem) { setItems((p) => [item, ...p]); setOpen(false); }
  function handleUpdated(item: InventoryItem) { setItems((p) => p.map((x) => (x.id === item.id ? item : x))); setOpen(false); setEditItem(undefined); }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInventoryItem(deleteTarget.id);
      setItems((p) => p.filter((i) => i.id !== deleteTarget.id));
      const name = ingredientsMap.get(deleteTarget.ingredient_id)?.name ?? "Item";
      toast.success(`"${name}" removed from inventory.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete item.");
    } finally {
      setDeleting(false);
      setDeleteTarget(undefined);
    }
  }

  const addButton = (
    <Button onClick={handleAdd}>
      <Plus className="me-2 h-4 w-4" />
      {t("inventory.addButton")}
    </Button>
  );

  const deleteTargetName = deleteTarget
    ? (ingredientsMap.get(deleteTarget.ingredient_id)?.name ?? "this item")
    : "";

  return (
    <PageContainer>
      <PageHeader
        title={t("inventory.pageTitle")}
        description={t("inventory.pageDescription")}
        action={addButton}
      />

      {loading ? (
        <LoadingState rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package2}
          title={t("inventory.emptyTitle")}
          description={t("inventory.emptyDescription")}
          action={<Button onClick={handleAdd}><Plus className="me-2 h-4 w-4" />{t("inventory.addButton")}</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <InventoryCard
              key={item.id}
              item={item}
              ingredientName={ingredientsMap.get(item.ingredient_id)?.name}
              ingredientUnit={ingredientsMap.get(item.ingredient_id)?.unit}
              onEdit={handleEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <AddInventoryDialog
        open={open}
        onOpenChange={handleDialogOpenChange}
        editItem={editItem}
        onCreated={handleCreated}
        onUpdated={handleUpdated}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => { if (!v) setDeleteTarget(undefined); }}
        title={t("inventory.deleteTitle")}
        description={t("inventory.deleteDescription", { name: deleteTargetName })}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
    </PageContainer>
  );
}

function InventoryCard({
  item,
  ingredientName,
  ingredientUnit,
  onEdit,
  onDelete,
}: {
  item: InventoryItem;
  ingredientName?: string;
  ingredientUnit?: string;
  onEdit: (i: InventoryItem) => void;
  onDelete: (i: InventoryItem) => void;
}) {
  const status = getStockStatus(item.quantity, item.minimum_quantity);

  const { t } = useLanguage();
  const statusConfig = {
    in_stock: { label: t("inventory.statusInStock"), icon: CheckCircle2, badgeVariant: "default" as const, color: "text-green-600" },
    low_stock: { label: t("inventory.statusLowStock"), icon: AlertTriangle, badgeVariant: "secondary" as const, color: "text-amber-600" },
    out_of_stock: { label: t("inventory.statusOutOfStock"), icon: AlertTriangle, badgeVariant: "destructive" as const, color: "text-red-600" },
  };

  const { label, icon: StatusIcon, badgeVariant, color } = statusConfig[status];

  return (
    <Card className={cn("group transition-shadow hover:shadow-md", status === "out_of_stock" && "border-red-200 dark:border-red-900")}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">
            {ingredientName ?? <span className="font-mono text-xs text-muted-foreground">{item.ingredient_id}</span>}
          </CardTitle>
          <Badge variant={badgeVariant} className="shrink-0">
            <StatusIcon className="mr-1 h-3 w-3" />
            {label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{t("inventory.labelCurrent")}</span>
            <span className={cn("font-semibold", color)}>
              {item.quantity}{ingredientUnit ? ` ${ingredientUnit}` : ""}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{t("inventory.labelMinimum")}</span>
            <span className="font-medium">
              {item.minimum_quantity}{ingredientUnit ? ` ${ingredientUnit}` : ""}
            </span>
          </div>
          {item.location && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span>{item.location}</span>
            </div>
          )}
          <div className="flex justify-end gap-1 pt-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(item)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => onDelete(item)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
