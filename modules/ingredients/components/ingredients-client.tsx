"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Leaf, Scale, DollarSign, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getIngredients, deleteIngredient } from "@/services/ingredients";
import type { Ingredient } from "@/types";
import { useLanguage } from "@/lib/i18n/context";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddIngredientDialog } from "./add-ingredient-dialog";
import { formatCurrency } from "@/lib/utils";

export function IngredientsClient() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<Ingredient | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | undefined>(undefined);
  const [deleting, setDeleting] = useState(false);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIngredients = useCallback(async () => {
    try {
      const data = await getIngredients();
      setIngredients(data);
    } catch (err) {
      console.error("[IngredientsClient] Failed to fetch:", err);
      toast.error(t("ingredients.pageTitle") + ": load error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchIngredients(); }, [fetchIngredients]);

  function handleAdd() { setEditItem(undefined); setOpen(true); }
  function handleEdit(i: Ingredient) { setEditItem(i); setOpen(true); }
  function handleDialogOpenChange(next: boolean) { setOpen(next); if (!next) setEditItem(undefined); }
  function handleCreated(i: Ingredient) { setIngredients((p) => [i, ...p]); setOpen(false); }
  function handleUpdated(i: Ingredient) { setIngredients((p) => p.map((x) => (x.id === i.id ? i : x))); setOpen(false); setEditItem(undefined); }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteIngredient(deleteTarget.id);
      setIngredients((p) => p.filter((i) => i.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.name}" deleted.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete ingredient.");
    } finally {
      setDeleting(false);
      setDeleteTarget(undefined);
    }
  }

  const addButton = (
    <Button onClick={handleAdd}>
      <Plus className="me-2 h-4 w-4" />
      {t("ingredients.addButton")}
    </Button>
  );

  return (
    <PageContainer>
      <PageHeader
        title={t("ingredients.pageTitle")}
        description={t("ingredients.pageDescription")}
        action={addButton}
      />

      {loading ? (
        <LoadingState rows={6} />
      ) : ingredients.length === 0 ? (
        <EmptyState
          icon={Leaf}
          title={t("ingredients.emptyTitle")}
          description={t("ingredients.emptyDescription")}
          action={<Button onClick={handleAdd}><Plus className="me-2 h-4 w-4" />{t("ingredients.addButton")}</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ingredients.map((ingredient) => (
            <IngredientCard
              key={ingredient.id}
              ingredient={ingredient}
              onEdit={handleEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <AddIngredientDialog
        open={open}
        onOpenChange={handleDialogOpenChange}
        editItem={editItem}
        onCreated={handleCreated}
        onUpdated={handleUpdated}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => { if (!v) setDeleteTarget(undefined); }}
        title={t("ingredients.deleteTitle")}
        description={t("ingredients.deleteDescription", { name: deleteTarget?.name ?? "" })}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
    </PageContainer>
  );
}

function IngredientCard({
  ingredient,
  onEdit,
  onDelete,
}: {
  ingredient: Ingredient;
  onEdit: (i: Ingredient) => void;
  onDelete: (i: Ingredient) => void;
}) {
  return (
    <Card className="group transition-shadow hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{ingredient.name}</CardTitle>
          <Badge variant="secondary" className="shrink-0">
            <Scale className="mr-1 h-3 w-3" />
            {ingredient.unit}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {ingredient.description && (
          <p className="mb-3 text-sm text-muted-foreground line-clamp-2">
            {ingredient.description}
          </p>
        )}
        <div className="flex items-center justify-between">
          {ingredient.cost_per_unit != null ? (
            <div className="flex items-center gap-1 text-sm font-medium">
              <DollarSign className="h-3.5 w-3.5 text-green-600" />
              <span>{formatCurrency(ingredient.cost_per_unit)} / {ingredient.unit}</span>
            </div>
          ) : <span />}
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(ingredient)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => onDelete(ingredient)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
