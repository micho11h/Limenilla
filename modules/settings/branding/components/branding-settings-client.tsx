"use client";

import { useState, useRef, useEffect } from "react";
import { Store, Palette, Monitor, Globe2, Lock, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { useBranding } from "../context";
import { ImageUploadCard, AvatarUploadCard } from "./image-upload-card";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({
  icon: Icon, title, description, locked, children,
}: {
  icon: React.ElementType; title: string; description?: string;
  locked?: boolean; children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-card">
      <div className="flex items-start gap-3 border-b p-5">
        <div className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          locked ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
        )}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold">{title}</p>
            {locked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                <Lock className="h-2.5 w-2.5" /> Manager only
              </span>
            )}
          </div>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

// ─── Shop name input with debounced save ──────────────────────────────────────

function ShopNameField({ disabled }: { disabled: boolean }) {
  const { t } = useLanguage();
  const { branding, updateShopName } = useBranding();
  const [value, setValue] = useState(branding.shopName);
  const [saved, setSaved] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep in sync when branding loads/changes externally
  useEffect(() => { setValue(branding.shopName); }, [branding.shopName]);

  function handleChange(v: string) {
    setValue(v);
    setSaved(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!v.trim()) return;
    timerRef.current = setTimeout(() => {
      updateShopName(v);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }, 600);
  }

  function handleSave() {
    if (!value.trim()) return;
    updateShopName(value);
    toast.success(t("branding.shopNameSaved"));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-2 max-w-sm">
      <label className="text-xs font-medium text-muted-foreground">{t("branding.shopName")}</label>
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={t("branding.shopNamePlaceholder")}
          disabled={disabled}
          className="h-9"
          onKeyDown={(e) => e.key === "Enter" && handleSave()}
        />
        <Button size="sm" variant="outline" className="h-9 shrink-0 gap-1.5" onClick={handleSave} disabled={disabled || !value.trim()}>
          {saved ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Check className="h-3.5 w-3.5" />}
          {t("branding.saveName")}
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground">{t("branding.shopNameHint")}</p>
    </div>
  );
}

// ─── Live preview pill ────────────────────────────────────────────────────────

function LivePreview() {
  const { branding } = useBranding();
  const { t } = useLanguage();
  return (
    <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
      <p className="text-xs font-semibold text-muted-foreground">{t("branding.livePreview")}</p>
      <div className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3 shadow-sm">
        {branding.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={branding.logoUrl} alt="logo" className="h-8 w-8 rounded-md object-contain" />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
            <Store className="h-4 w-4 text-primary-foreground" />
          </div>
        )}
        <span className="text-sm font-semibold">{branding.shopName}</span>
      </div>
      {branding.faviconUrl && (
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={branding.faviconUrl} alt="favicon" className="h-5 w-5 rounded" />
          <span className="text-xs text-muted-foreground">Browser tab icon</span>
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function BrandingSettingsClient() {
  const { t } = useLanguage();
  const { user, isManager } = useAuth();
  const {
    branding,
    updateLogo, updateLogoDark, removeLogo, removeLogoDark,
    updateFavicon, removeFavicon,
    getProfileImage, updateProfileImage, removeProfileImage,
    profileImageVersion,
  } = useBranding();

  const profileImage = user ? getProfileImage(user.id) : null;

  const initials = user
    ? user.full_name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  return (
    <PageContainer>
      <PageHeader
        title={t("branding.title")}
        description={t("branding.description")}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Left column — settings */}
        <div className="space-y-6">

          {/* ── Shop Identity (manager only) ─────────────────────────────── */}
          <Section
            icon={Store}
            title={t("branding.shopIdentity")}
            description={t("branding.shopIdentityDescription")}
            locked={!isManager}
          >
            <div className="space-y-5">
              <ShopNameField disabled={!isManager} />

              <div className="grid gap-4 sm:grid-cols-2">
                <ImageUploadCard
                  label={t("branding.logo")}
                  description={t("branding.logoDescription")}
                  currentImage={branding.logoUrl}
                  defaultIcon={<Store className="h-7 w-7 opacity-30" />}
                  onUpload={(b) => { updateLogo(b); toast.success(t("branding.logoUpdated")); }}
                  onRemove={() => { removeLogo(); toast.success(t("branding.logoRemoved")); }}
                  aspect="wide"
                  disabled={!isManager}
                />
                <ImageUploadCard
                  label={t("branding.logoDark")}
                  description={t("branding.logoDarkDescription")}
                  currentImage={branding.logoDarkUrl}
                  defaultIcon={<Monitor className="h-7 w-7 opacity-30" />}
                  onUpload={(b) => { updateLogoDark(b); toast.success(t("branding.logoDarkUpdated")); }}
                  onRemove={() => { removeLogoDark(); toast.success(t("branding.logoRemoved")); }}
                  aspect="wide"
                  disabled={!isManager}
                />
              </div>
            </div>
          </Section>

          {/* ── Favicon (manager only) ───────────────────────────────────── */}
          <Section
            icon={Globe2}
            title={t("branding.faviconSection")}
            description={t("branding.faviconDescription")}
            locked={!isManager}
          >
            <ImageUploadCard
              label={t("branding.favicon")}
              description={t("branding.faviconHint")}
              currentImage={branding.faviconUrl}
              defaultIcon={<Globe2 className="h-7 w-7 opacity-30" />}
              onUpload={(b) => { updateFavicon(b); toast.success(t("branding.faviconUpdated")); }}
              onRemove={() => { removeFavicon(); toast.success(t("branding.faviconRemoved")); }}
              aspect="favicon"
              disabled={!isManager}
              className="max-w-xs"
            />
          </Section>

          {/* ── Profile image (all users) ────────────────────────────────── */}
          <Section
            icon={Palette}
            title={t("branding.profileSection")}
            description={t("branding.profileImageDescription")}
          >
            <AvatarUploadCard
              key={profileImageVersion}
              currentImage={profileImage}
              initials={initials}
              onUpload={(b) => {
                if (user) {
                  updateProfileImage(user.id, b);
                  toast.success(t("branding.profileImageUpdated"));
                }
              }}
              onRemove={() => {
                if (user) {
                  removeProfileImage(user.id);
                  toast.success(t("branding.profileImageRemoved"));
                }
              }}
            />
          </Section>
        </div>

        {/* Right column — live preview */}
        <div className="space-y-4">
          <LivePreview />
          {isManager && (
            <div className="rounded-xl border bg-card p-4 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">{t("branding.resetSection")}</p>
              <p className="text-xs text-muted-foreground">{t("branding.resetDescription")}</p>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
