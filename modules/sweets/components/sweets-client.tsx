"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Candy, Tag, DollarSign, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getSweets, deleteSweet } from "@/services/sweets";
import type { Sweet } from "@/types";
import { useLanguage } from "@/lib/i18n/context";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AddSweetDialog } from "./add-sweet-dialog";
import { formatCurrency } from "@/lib/utils";

export function SweetsClient() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<Sweet | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Sweet | undefined>(undefined);
  const [deleting, setDeleting] = useState(false);
  const [sweets, setSweets] = useState<Sweet[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSweets = useCallback(async () => {
    try {
      const data = await getSweets();
      setSweets(data);
    } catch (err) {
      console.error("[SweetsClient] Failed to fetch sweets:", err);
      toast.error(t("sweets.pageTitle") + ": load error");
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { fetchSweets(); }, [fetchSweets]);

  function handleAdd() { setEditItem(undefined); setOpen(true); }
  function handleEdit(sweet: Sweet) { setEditItem(sweet); setOpen(true); }
  function handleDialogOpenChange(next: boolean) { setOpen(next); if (!next) setEditItem(undefined); }
  function handleCreated(sweet: Sweet) { setSweets((p) => [sweet, ...p]); setOpen(false); }
  function handleUpdated(sweet: Sweet) { setSweets((p) => p.map((s) => (s.id === sweet.id ? sweet : s))); setOpen(false); setEditItem(undefined); }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSweet(deleteTarget.id);
      setSweets((p) => p.filter((s) => s.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.name}" ${t("confirm.deleting").replace("...", "")}`);
    } catch (err) {
      console.error("[SweetsClient] Delete failed:", err);
      toast.error(err instanceof Error ? err.message : t("sweets.deleteTitle"));
    } finally {
      setDeleting(false);
      setDeleteTarget(undefined);
    }
  }

  const addButton = (
    <Button onClick={handleAdd}>
      <Plus className="me-2 h-4 w-4" />
      {t("sweets.addButton")}
    </Button>
  );

  return (
    <PageContainer>
      <PageHeader
        title={t("sweets.pageTitle")}
        description={t("sweets.pageDescription")}
        action={addButton}
      />

      {loading ? (
        <LoadingState rows={6} />
      ) : sweets.length === 0 ? (
        <EmptyState
          icon={Candy}
          title={t("sweets.emptyTitle")}
          description={t("sweets.emptyDescription")}
          action={<Button onClick={handleAdd}><Plus className="me-2 h-4 w-4" />{t("sweets.addButton")}</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sweets.map((sweet) => (
            <SweetCard
              key={sweet.id}
              sweet={sweet}
              onEdit={handleEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <AddSweetDialog
        open={open}
        onOpenChange={handleDialogOpenChange}
        editItem={editItem}
        onCreated={handleCreated}
        onUpdated={handleUpdated}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => { if (!v) setDeleteTarget(undefined); }}
        title={t("sweets.deleteTitle")}
        description={t("sweets.deleteDescription", { name: deleteTarget?.name ?? "" })}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
    </PageContainer>
  );
}

function SweetCard({
  sweet,
  onEdit,
  onDelete,
}: {
  sweet: Sweet;
  onEdit: (s: Sweet) => void;
  onDelete: (s: Sweet) => void;
}) {
  const { t } = useLanguage();
  return (
    <Card className="group transition-shadow hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{sweet.name}</CardTitle>
          <Badge variant={sweet.is_active ? "default" : "secondary"}>
            {sweet.is_active ? t("sweets.statusActive") : t("sweets.statusInactive")}
          </Badge>
        </div>
        {sweet.category && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Tag className="h-3 w-3" />
            <span>{t(`sweets.categories.${sweet.category}`)}</span>
          </div>
        )}
      </CardHeader>
      <CardContent>
        {sweet.description && (
          <CardDescription className="mb-3 line-clamp-2">
            {sweet.description}
          </CardDescription>
        )}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {sweet.price != null && (
              <div className="flex items-center gap-1 text-sm font-medium">
                <DollarSign className="h-3.5 w-3.5 text-green-600" />
                <span>{formatCurrency(sweet.price)}</span>
              </div>
            )}
            {sweet.cost != null && (
              <span className="text-xs text-muted-foreground">
                {t("sweets.labelCost", { value: formatCurrency(sweet.cost) })}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(sweet)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => onDelete(sweet)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
