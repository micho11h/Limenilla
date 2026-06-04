"use client";

import { useRef, useState, type DragEvent } from "react";
import { Upload, X, ImageIcon, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { validateImageFile, fileToBase64 } from "../services";
import { Button } from "@/components/ui/button";

// ─── Types ────────────────────────────────────────────────────────────────────

type AspectVariant = "square" | "wide" | "favicon" | "avatar";

interface ImageUploadCardProps {
  label: string;
  description?: string;
  currentImage: string | null;
  defaultIcon?: React.ReactNode;
  onUpload: (base64: string) => void;
  onRemove: () => void;
  aspect?: AspectVariant;
  disabled?: boolean;
  className?: string;
}

const ASPECT_CLASSES: Record<AspectVariant, string> = {
  square:  "aspect-square  max-h-36",
  wide:    "aspect-[3/1]   max-h-28",
  favicon: "aspect-square  max-h-16 max-w-[64px]",
  avatar:  "aspect-square  max-h-24 max-w-[96px] rounded-full",
};

// ─── Component ────────────────────────────────────────────────────────────────

export function ImageUploadCard({
  label, description, currentImage, defaultIcon,
  onUpload, onRemove, aspect = "wide", disabled = false, className,
}: ImageUploadCardProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function processFile(file: File) {
    setError(null);
    const err = validateImageFile(file);
    if (err === "FILE_TYPE") { setError(t("branding.errorFileType")); return; }
    if (err === "FILE_SIZE") { setError(t("branding.errorFileSize")); return; }
    setProcessing(true);
    try {
      const base64 = await fileToBase64(file);
      onUpload(base64);
    } catch {
      setError(t("branding.errorUpload"));
    } finally {
      setProcessing(false);
    }
  }

  function onDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!disabled) setDragging(true);
  }
  function onDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
  }
  async function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files[0];
    if (file) await processFile(file);
  }
  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) await processFile(file);
    // reset so same file can be re-selected
    if (inputRef.current) inputRef.current.value = "";
  }

  const previewCls = ASPECT_CLASSES[aspect];

  return (
    <div className={cn("rounded-xl border bg-card p-5 space-y-4", className)}>
      {/* Header */}
      <div>
        <p className="text-sm font-semibold">{label}</p>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>

      {/* Drop zone */}
      <div
        onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed transition-all",
          "min-h-[100px] p-4 cursor-pointer select-none",
          dragging  ? "border-primary bg-primary/5 scale-[1.01]" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30",
          disabled && "pointer-events-none opacity-50",
          processing && "pointer-events-none"
        )}
      >
        {currentImage ? (
          // ── Preview ──────────────────────────────────────────────────────────
          <div className={cn("overflow-hidden rounded-lg object-cover", previewCls)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentImage}
              alt={label}
              className={cn("h-full w-full object-contain", aspect === "avatar" && "rounded-full object-cover")}
            />
          </div>
        ) : (
          // ── Placeholder ───────────────────────────────────────────────────────
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            {defaultIcon ?? <ImageIcon className="h-8 w-8 opacity-40" />}
            <div className="text-center">
              <p className="text-xs font-medium">
                {dragging ? t("branding.dragActive") : t("branding.dragDrop")}
              </p>
              <p className="mt-0.5 text-[11px] opacity-60">{t("branding.formats")}</p>
            </div>
          </div>
        )}

        {/* Drag overlay hint */}
        {dragging && (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-primary/10">
            <Upload className="h-8 w-8 text-primary" />
          </div>
        )}

        {/* Processing spinner */}
        {processing && (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/70">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        )}
      </div>

      {/* Error */}
      {error && <p className="text-xs text-destructive">{error}</p>}

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button" variant="outline" size="sm"
          disabled={disabled || processing}
          onClick={() => inputRef.current?.click()}
          className="gap-1.5"
        >
          <Upload className="h-3.5 w-3.5" />
          {currentImage ? t("branding.changeImage") : t("branding.uploadImage")}
        </Button>
        {currentImage && (
          <Button
            type="button" variant="ghost" size="sm"
            disabled={disabled || processing}
            onClick={(e) => { e.stopPropagation(); onRemove(); setError(null); }}
            className="gap-1.5 text-destructive hover:text-destructive"
          >
            <X className="h-3.5 w-3.5" />
            {t("branding.removeImage")}
          </Button>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp"
        className="hidden" onChange={onFileChange}
      />
    </div>
  );
}

// ─── Avatar variant (compact, round) ─────────────────────────────────────────

export function AvatarUploadCard({
  currentImage, onUpload, onRemove, initials, disabled = false,
}: {
  currentImage: string | null;
  onUpload: (base64: string) => void;
  onRemove: () => void;
  initials?: string;
  disabled?: boolean;
}) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function processFile(file: File) {
    setError(null);
    const err = validateImageFile(file);
    if (err === "FILE_TYPE") { setError(t("branding.errorFileType")); return; }
    if (err === "FILE_SIZE")  { setError(t("branding.errorFileSize")); return; }
    setProcessing(true);
    try { onUpload(await fileToBase64(file)); }
    catch { setError(t("branding.errorUpload")); }
    finally { setProcessing(false); if (inputRef.current) inputRef.current.value = ""; }
  }

  return (
    <div className="flex items-center gap-5">
      {/* Avatar preview */}
      <div
        className="relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-full border-2 border-dashed border-muted-foreground/30 transition-all hover:border-primary/60"
        onClick={() => !disabled && inputRef.current?.click()}
      >
        {currentImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={currentImage} alt="avatar" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary font-semibold text-xl">
            {initials ?? "?"}
          </div>
        )}
        {processing && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 rounded-full">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        )}
        {/* Hover overlay */}
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 hover:opacity-100 transition-opacity">
          <Upload className="h-5 w-5 text-white" />
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={disabled || processing}
            onClick={() => inputRef.current?.click()} className="gap-1.5">
            <Upload className="h-3.5 w-3.5" />
            {currentImage ? t("branding.changeImage") : t("branding.uploadImage")}
          </Button>
          {currentImage && (
            <Button type="button" variant="ghost" size="sm" disabled={disabled}
              onClick={() => { onRemove(); setError(null); }}
              className="gap-1.5 text-destructive hover:text-destructive">
              <RotateCcw className="h-3.5 w-3.5" />
              {t("branding.removeImage")}
            </Button>
          )}
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <p className="text-[11px] text-muted-foreground">{t("branding.formats")}</p>
      </div>

      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp"
        className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }} />
    </div>
  );
}
