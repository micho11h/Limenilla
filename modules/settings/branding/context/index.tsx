"use client";

import {
  createContext, useContext, useState, useEffect, useCallback, type ReactNode,
} from "react";
import { brandingService } from "../services";
import type { BrandingConfig } from "../types";

// ─── Context shape ─────────────────────────────────────────────────────────────

interface BrandingContextValue {
  branding: BrandingConfig;
  updateShopName: (name: string) => void;
  updateLogo: (base64: string) => void;
  updateLogoDark: (base64: string) => void;
  removeLogo: () => void;
  removeLogoDark: () => void;
  updateFavicon: (base64: string) => void;
  removeFavicon: () => void;
  resetBranding: () => void;
  getProfileImage: (userId: string) => string | null;
  updateProfileImage: (userId: string, base64: string) => void;
  removeProfileImage: (userId: string) => void;
  /** Trigger a re-render of profile images across the app */
  profileImageVersion: number;
}

const BrandingContext = createContext<BrandingContextValue | null>(null);

// ─── Favicon helper ───────────────────────────────────────────────────────────

function applyFavicon(url: string | null): void {
  if (typeof document === "undefined") return;
  const DEFAULT = "/favicon.ico";
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = url ?? DEFAULT;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<BrandingConfig>(() => brandingService.getBranding());
  const [profileImageVersion, setProfileImageVersion] = useState(0);

  // Apply favicon whenever it changes
  useEffect(() => { applyFavicon(branding.faviconUrl); }, [branding.faviconUrl]);

  // Sync title suffix with shop name (client-side only)
  useEffect(() => {
    if (branding.shopName && typeof document !== "undefined") {
      const base = document.title.split(" | ")[1] ?? document.title;
      document.title = base ? `${base} | ${branding.shopName}` : branding.shopName;
    }
  }, [branding.shopName]);

  const wrap = useCallback((fn: () => BrandingConfig) => {
    const next = fn();
    setBranding(next);
  }, []);

  const bumpProfile = useCallback(() => setProfileImageVersion((v) => v + 1), []);

  return (
    <BrandingContext.Provider value={{
      branding,
      updateShopName:    (n)  => wrap(() => brandingService.updateShopName(n)),
      updateLogo:        (b)  => wrap(() => brandingService.updateLogo(b)),
      updateLogoDark:    (b)  => wrap(() => brandingService.updateLogoDark(b)),
      removeLogo:        ()   => wrap(() => brandingService.removeLogo()),
      removeLogoDark:    ()   => wrap(() => brandingService.removeLogoDark()),
      updateFavicon:     (b)  => wrap(() => brandingService.updateFavicon(b)),
      removeFavicon:     ()   => wrap(() => brandingService.removeFavicon()),
      resetBranding:     ()   => wrap(() => brandingService.resetBranding()),
      getProfileImage:   (id) => brandingService.getProfileImage(id),
      updateProfileImage: (id, b) => { brandingService.updateProfileImage(id, b); bumpProfile(); },
      removeProfileImage: (id)    => { brandingService.removeProfileImage(id);    bumpProfile(); },
      profileImageVersion,
    }}>
      {children}
    </BrandingContext.Provider>
  );
}

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useBranding(): BrandingContextValue {
  const ctx = useContext(BrandingContext);
  if (!ctx) throw new Error("useBranding must be used inside BrandingProvider");
  return ctx;
}
