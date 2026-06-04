"use client";

import {
  createContext, useContext, useState, useCallback, useEffect, type ReactNode,
} from "react";
import { appearanceService } from "../services";
import type { AppearanceConfig } from "../types";
import { DEFAULT_APPEARANCE } from "../types";

// ─── Context shape ─────────────────────────────────────────────────────────────

interface AppearanceContextValue {
  appearance: AppearanceConfig;
  updateBackground: (base64: string) => void;
  removeBackground: () => void;
  updateControls: (partial: Partial<Omit<AppearanceConfig, "backgroundImage" | "updated_at">>) => void;
  resetAppearance: () => void;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

// ─── Provider ──────────────────────────────────────────────────────────────────

export function AppearanceProvider({ children }: { children: ReactNode }) {
  // ⚠️  Must NOT read localStorage here — this runs on the server during SSR.
  // The server always gets DEFAULT_APPEARANCE, but the client lazy-initializer
  // would read localStorage and get different values → hydration mismatch.
  // Instead: start with a stable default, then hydrate from localStorage in useEffect.
  const [appearance, setAppearance] = useState<AppearanceConfig>({
    ...DEFAULT_APPEARANCE,
  });

  useEffect(() => {
    // Client-only: load real saved appearance after hydration
    setAppearance(appearanceService.getAppearance());
  }, []);

  const wrap = useCallback((fn: () => AppearanceConfig) => {
    setAppearance(fn());
  }, []);

  return (
    <AppearanceContext.Provider value={{
      appearance,
      updateBackground: (b) => wrap(() => appearanceService.updateBackground(b)),
      removeBackground: ()  => wrap(() => appearanceService.removeBackground()),
      updateControls:   (p) => wrap(() => appearanceService.updateControls(p)),
      resetAppearance:  ()  => wrap(() => appearanceService.resetAppearance()),
    }}>
      {children}
    </AppearanceContext.Provider>
  );
}

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error("useAppearance must be used inside AppearanceProvider");
  return ctx;
}
