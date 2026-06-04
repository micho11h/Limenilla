"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, ChefHat, Layers, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getRecipes, deleteRecipe } from "@/services/recipes";
import { getSweets } from "@/services/sweets";
import type { Recipe, Sweet } from "@/types";
import { useLanguage } from "@/lib/i18n/context";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddRecipeDialog } from "./add-recipe-dialog";
import { formatDate } from "@/lib/utils";

export function RecipesClient() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<Recipe | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Recipe | undefined>(undefined);
  const [deleting, setDeleting] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [sweetsMap, setSweetsMap] = useState<Map<string, Sweet>>(new Map());
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [recipeData, sweetData] = await Promise.all([getRecipes(), getSweets()]);
      setRecipes(recipeData);
      setSweetsMap(new Map(sweetData.map((s) => [s.id, s])));
    } catch (err) {
      console.error("[RecipesClient] Failed to fetch:", err);
      toast.error(t("recipes.pageTitle") + ": load error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  function handleAdd() { setEditItem(undefined); setOpen(true); }
  function handleEdit(r: Recipe) { setEditItem(r); setOpen(true); }
  function handleDialogOpenChange(next: boolean) { setOpen(next); if (!next) setEditItem(undefined); }
  function handleCreated(r: Recipe) { setRecipes((p) => [r, ...p]); setOpen(false); }
  function handleUpdated(r: Recipe) { setRecipes((p) => p.map((x) => (x.id === r.id ? r : x))); setOpen(false); setEditItem(undefined); }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteRecipe(deleteTarget.id);
      setRecipes((p) => p.filter((r) => r.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.name}" deleted.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete recipe.");
    } finally {
      setDeleting(false);
      setDeleteTarget(undefined);
    }
  }

  const addButton = (
    <Button onClick={handleAdd}>
      <Plus className="me-2 h-4 w-4" />
      {t("recipes.addButton")}
    </Button>
  );

  return (
    <PageContainer>
      <PageHeader
        title={t("recipes.pageTitle")}
        description={t("recipes.pageDescription")}
        action={addButton}
      />

      {loading ? (
        <LoadingState rows={6} />
      ) : recipes.length === 0 ? (
        <EmptyState
          icon={ChefHat}
          title={t("recipes.emptyTitle")}
          description={t("recipes.emptyDescription")}
          action={<Button onClick={handleAdd}><Plus className="me-2 h-4 w-4" />{t("recipes.addButton")}</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              sweetName={sweetsMap.get(recipe.sweet_id)?.name}
              onEdit={handleEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <AddRecipeDialog
        open={open}
        onOpenChange={handleDialogOpenChange}
        editItem={editItem}
        onCreated={handleCreated}
        onUpdated={handleUpdated}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => { if (!v) setDeleteTarget(undefined); }}
        title={t("recipes.deleteTitle")}
        description={t("recipes.deleteDescription", { name: deleteTarget?.name ?? "" })}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
    </PageContainer>
  );
}

function RecipeCard({
  recipe,
  sweetName,
  onEdit,
  onDelete,
}: {
  recipe: Recipe;
  sweetName?: string;
  onEdit: (r: Recipe) => void;
  onDelete: (r: Recipe) => void;
}) {
  const { t } = useLanguage();
  return (
    <Card className="group transition-shadow hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{recipe.name}</CardTitle>
          <Badge variant={recipe.is_active ? "default" : "secondary"}>
            {recipe.is_active ? t("sweets.statusActive") : t("sweets.statusInactive")}
          </Badge>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Layers className="h-3 w-3" />
            {t("recipes.yieldLabel", { count: String(recipe.yield) })}
          </span>
          {sweetName && <span className="truncate">· {sweetName}</span>}
        </div>
      </CardHeader>
      <CardContent>
        {recipe.instructions && (
          <p className="mb-3 text-sm text-muted-foreground line-clamp-3">
            {recipe.instructions}
          </p>
        )}
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {formatDate(recipe.created_at)}
          </p>
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(recipe)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => onDelete(recipe)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
