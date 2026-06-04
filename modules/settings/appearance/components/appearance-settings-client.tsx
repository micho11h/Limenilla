"use client";

import { useRef, useState, type DragEvent } from "react";
import {
  Upload, X, RotateCcw, ImageIcon, Eye, SlidersHorizontal,
  Sun, Contrast, Move, ZoomIn, Palette,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { useAppearance } from "../context";
import { validateBgFile, fileToBase64 } from "../services";
import type { BgSize, BgPosition, OverlayColor } from "../types";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";

// ─── Section card wrapper ─────────────────────────────────────────────────────

function Section({ title, icon, children, className }: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border bg-card p-5 space-y-5", className)}>
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </span>
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      {children}
    </div>
  );
}

// ─── Slider control ───────────────────────────────────────────────────────────

function SliderControl({
  label, value, min, max, step = 1, unit = "", onChange,
}: {
  label: string; value: number; min: number; max: number;
  step?: number; unit?: string; onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="text-xs font-semibold tabular-nums w-10 text-end">
          {value}{unit}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none bg-muted"
        style={{ accentColor: "hsl(var(--primary))" }}
      />
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  );
}

// ─── Chip selector ────────────────────────────────────────────────────────────

function ChipSelect<T extends string>({
  value, options, onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
            value === opt.value
              ? "border-primary bg-primary/10 text-primary"
              : "border-input bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function AppearanceSettingsClient() {
  const { t } = useLanguage();
  const { isManager } = useAuth();
  const {
    appearance,
    updateBackground, removeBackground,
    updateControls, resetAppearance,
  } = useAppearance();

  const inputRef  = useRef<HTMLInputElement>(null);
  const [dragging, setDragging]     = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError]           = useState<string | null>(null);

  // ── File handling ──────────────────────────────────────────────────────────

  async function processFile(file: File) {
    setError(null);
    const err = validateBgFile(file);
    if (err === "FILE_TYPE") { setError(t("appearance.errorFileType")); return; }
    if (err === "FILE_SIZE") { setError(t("appearance.errorFileSize")); return; }
    setProcessing(true);
    try {
      const b64 = await fileToBase64(file);
      updateBackground(b64);
      toast.success(t("appearance.backgroundApplied"));
    } catch {
      setError(t("appearance.errorUpload"));
    } finally {
      setProcessing(false);
    }
  }

  function onDragOver(e: DragEvent) { e.preventDefault(); if (isManager) setDragging(true); }
  function onDragLeave(e: DragEvent) { e.preventDefault(); setDragging(false); }
  async function onDrop(e: DragEvent) {
    e.preventDefault(); setDragging(false);
    if (!isManager) return;
    const file = e.dataTransfer.files[0];
    if (file) await processFile(file);
  }
  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) await processFile(file);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleRemove() {
    removeBackground();
    toast.success(t("appearance.backgroundRemoved"));
  }

  function handleReset() {
    resetAppearance();
    toast.success(t("appearance.backgroundReset"));
  }

  // ── Options ────────────────────────────────────────────────────────────────

  const sizeOptions: { value: BgSize; label: string }[] = [
    { value: "cover",   label: t("appearance.sizeCover")   },
    { value: "contain", label: t("appearance.sizeContain") },
    { value: "tile",    label: t("appearance.sizeTile")    },
  ];

  const positionOptions: { value: BgPosition; label: string }[] = [
    { value: "center", label: t("appearance.posCenter") },
    { value: "top",    label: t("appearance.posTop")    },
    { value: "bottom", label: t("appearance.posBottom") },
    { value: "left",   label: t("appearance.posLeft")   },
    { value: "right",  label: t("appearance.posRight")  },
  ];

  const overlayColorOptions: { value: OverlayColor; label: string }[] = [
    { value: "black", label: t("appearance.overlayDark")  },
    { value: "white", label: t("appearance.overlayLight") },
  ];

  // ── Mini preview of overlay colour ────────────────────────────────────────

  const previewOverlay = appearance.overlayColor === "black"
    ? `rgba(0,0,0,${appearance.overlayOpacity / 100})`
    : `rgba(255,255,255,${appearance.overlayOpacity / 100})`;

  return (
    <PageContainer>
      <PageHeader
        title={t("appearance.title")}
        description={t("appearance.description")}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        {/* ── Left column ─────────────────────────────────────────── */}
        <div className="space-y-5">

          {/* Upload */}
          <Section title={t("appearance.uploadSection")} icon={<Upload className="h-4 w-4" />}>
            {/* Drop zone */}
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => isManager && !processing && inputRef.current?.click()}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed",
                "min-h-[220px] transition-all duration-200 select-none",
                isManager && !processing ? "cursor-pointer" : "cursor-default",
                dragging
                  ? "border-primary bg-primary/5 scale-[1.01]"
                  : "border-muted-foreground/25 hover:border-primary/40 hover:bg-muted/20",
                (!isManager || processing) && "pointer-events-none"
              )}
            >
              {appearance.backgroundImage ? (
                /* Preview */
                <div className="relative w-full h-full min-h-[220px] overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={appearance.backgroundImage}
                    alt="background preview"
                    className="h-full w-full object-cover rounded-xl"
                    style={{ minHeight: 220 }}
                  />
                  {/* Overlay tint preview */}
                  <div
                    className="absolute inset-0 rounded-xl transition-all duration-300"
                    style={{ backgroundColor: previewOverlay }}
                  />
                  {/* Change hint */}
                  {isManager && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-black/40 opacity-0 hover:opacity-100 transition-opacity duration-200">
                      <Upload className="h-7 w-7 text-white drop-shadow" />
                      <span className="text-xs font-semibold text-white drop-shadow">
                        {t("appearance.clickToChange")}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                /* Placeholder */
                <div className="flex flex-col items-center gap-3 text-muted-foreground p-6">
                  <div className={cn(
                    "flex h-16 w-16 items-center justify-center rounded-2xl transition-colors",
                    dragging ? "bg-primary/15 text-primary" : "bg-muted"
                  )}>
                    <ImageIcon className="h-8 w-8" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {dragging ? t("appearance.dropNow") : t("appearance.dragOrClick")}
                    </p>
                    <p className="text-xs text-muted-foreground">{t("appearance.supportedFormats")}</p>
                    {!isManager && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-medium mt-2">
                        {t("appearance.managerOnly")}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Drag overlay icon */}
              {dragging && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-primary/10 border-2 border-primary">
                  <Upload className="h-10 w-10 text-primary" />
                </div>
              )}

              {/* Processing spinner */}
              {processing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-background/80 gap-2">
                  <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                  <span className="text-xs text-muted-foreground">{t("appearance.processing")}</span>
                </div>
              )}
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            {/* Action buttons */}
            {isManager && (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button" variant="outline" size="sm" disabled={processing}
                  onClick={() => inputRef.current?.click()}
                  className="gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {appearance.backgroundImage
                    ? t("appearance.changeBackground")
                    : t("appearance.uploadBackground")}
                </Button>
                {appearance.backgroundImage && (
                  <Button
                    type="button" variant="ghost" size="sm" disabled={processing}
                    onClick={handleRemove}
                    className="gap-1.5 text-destructive hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                    {t("appearance.removeBackground")}
                  </Button>
                )}
                <Button
                  type="button" variant="ghost" size="sm" disabled={processing}
                  onClick={handleReset}
                  className="gap-1.5 ms-auto"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t("appearance.restoreDefaults")}
                </Button>
              </div>
            )}

            <input
              ref={inputRef} type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={onFileChange}
              disabled={!isManager}
            />
          </Section>

          {/* Background controls */}
          <Section title={t("appearance.controlsSection")} icon={<SlidersHorizontal className="h-4 w-4" />}>
            <div className="grid gap-6 sm:grid-cols-2">

              {/* Blur */}
              <SliderControl
                label={t("appearance.blur")}
                value={appearance.backgroundBlur}
                min={0} max={20} step={1} unit="px"
                onChange={v => updateControls({ backgroundBlur: v })}
              />

              {/* Overlay opacity */}
              <SliderControl
                label={t("appearance.overlayOpacity")}
                value={appearance.overlayOpacity}
                min={0} max={80} step={5} unit="%"
                onChange={v => updateControls({ overlayOpacity: v })}
              />
            </div>

            {/* Overlay color */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t("appearance.overlayColor")}</p>
              <ChipSelect
                value={appearance.overlayColor}
                options={overlayColorOptions}
                onChange={v => updateControls({ overlayColor: v })}
              />
            </div>

            {/* Background size */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t("appearance.bgSize")}</p>
              <ChipSelect
                value={appearance.backgroundSize}
                options={sizeOptions}
                onChange={v => updateControls({ backgroundSize: v })}
              />
            </div>

            {/* Background position */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t("appearance.bgPosition")}</p>
              <ChipSelect
                value={appearance.backgroundPosition}
                options={positionOptions}
                onChange={v => updateControls({ backgroundPosition: v })}
              />
            </div>
          </Section>
        </div>

        {/* ── Right column — live preview card ──────────────────────── */}
        <div className="space-y-5">
          <Section title={t("appearance.previewSection")} icon={<Eye className="h-4 w-4" />} className="sticky top-4">
            {/* Mini app mockup */}
            <div className="rounded-lg overflow-hidden border" style={{ height: 340 }}>
              <div className="relative w-full h-full overflow-hidden bg-muted">
                {/* BG image preview */}
                {appearance.backgroundImage && (
                  <>
                    <div
                      className="absolute inset-0 transition-all duration-300"
                      style={{
                        backgroundImage: `url(${appearance.backgroundImage})`,
                        backgroundSize: appearance.backgroundSize === "tile" ? "auto" : appearance.backgroundSize,
                        backgroundRepeat: appearance.backgroundSize === "tile" ? "repeat" : "no-repeat",
                        backgroundPosition: appearance.backgroundPosition,
                        filter: appearance.backgroundBlur > 0 ? `blur(${appearance.backgroundBlur * 0.4}px)` : undefined,
                        transform: appearance.backgroundBlur > 0 ? "scale(1.08)" : undefined,
                      }}
                    />
                    <div className="absolute inset-0 transition-all duration-300" style={{ backgroundColor: previewOverlay }} />
                  </>
                )}

                {/* Mockup navbar */}
                <div className="absolute top-0 inset-x-0 h-8 flex items-center px-3 gap-2"
                  style={{
                    background: appearance.backgroundImage
                      ? "rgba(255,255,255,0.82)"
                      : "hsl(var(--background))",
                    backdropFilter: appearance.backgroundImage ? "blur(8px)" : undefined,
                    borderBottom: "1px solid rgba(0,0,0,0.08)",
                  }}>
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <div className="h-1.5 w-16 rounded-full bg-muted-foreground/30" />
                  <div className="ms-auto h-5 w-5 rounded-full bg-primary/20" />
                </div>

                {/* Mockup sidebar */}
                <div className="absolute top-8 bottom-0 start-0 w-14 flex flex-col gap-2 p-2"
                  style={{
                    background: appearance.backgroundImage
                      ? "rgba(255,255,255,0.82)"
                      : "hsl(var(--sidebar))",
                    backdropFilter: appearance.backgroundImage ? "blur(8px)" : undefined,
                    borderInlineEnd: "1px solid rgba(0,0,0,0.08)",
                  }}>
                  {[1,2,3,4,5].map(i => (
                    <div key={i} className="h-1.5 w-full rounded-full bg-muted-foreground/20" />
                  ))}
                </div>

                {/* Mockup content cards */}
                <div className="absolute top-12 bottom-4 start-16 end-4 grid grid-cols-2 gap-2 p-1">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="rounded-md border"
                      style={{
                        background: appearance.backgroundImage
                          ? "rgba(255,255,255,0.75)"
                          : "hsl(var(--card))",
                        backdropFilter: appearance.backgroundImage ? "blur(4px)" : undefined,
                      }}>
                      <div className="p-2 space-y-1.5">
                        <div className="h-1.5 w-3/4 rounded-full bg-muted-foreground/25" />
                        <div className="h-1.5 w-1/2 rounded-full bg-muted-foreground/15" />
                      </div>
                    </div>
                  ))}
                </div>

                {/* "No background" placeholder text */}
                {!appearance.backgroundImage && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center space-y-1">
                      <Palette className="h-8 w-8 mx-auto text-muted-foreground/40" />
                      <p className="text-[11px] text-muted-foreground/60">{t("appearance.noBackground")}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <p className="text-muted-foreground">{t("appearance.blur")}</p>
                <p className="font-semibold">{appearance.backgroundBlur}px</p>
              </div>
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <p className="text-muted-foreground">{t("appearance.overlayOpacity")}</p>
                <p className="font-semibold">{appearance.overlayOpacity}%</p>
              </div>
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <p className="text-muted-foreground">{t("appearance.bgSize")}</p>
                <p className="font-semibold capitalize">{appearance.backgroundSize}</p>
              </div>
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <p className="text-muted-foreground">{t("appearance.bgPosition")}</p>
                <p className="font-semibold capitalize">{appearance.backgroundPosition}</p>
              </div>
            </div>
          </Section>

          {/* Tips card */}
          <div className="rounded-xl border bg-muted/30 p-4 space-y-2">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5 text-amber-500" />
              {t("appearance.tipsTitle")}
            </p>
            <ul className="space-y-1.5 text-xs text-muted-foreground list-none">
              <li>• {t("appearance.tip1")}</li>
              <li>• {t("appearance.tip2")}</li>
              <li>• {t("appearance.tip3")}</li>
            </ul>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
