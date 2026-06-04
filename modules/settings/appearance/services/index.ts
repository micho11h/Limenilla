import type { AppearanceConfig, BgUploadError } from "../types";
import { DEFAULT_APPEARANCE, APPEARANCE_KEY, BG_ALLOWED_TYPES, BG_MAX_BYTES } from "../types";

// ─── Storage helpers ───────────────────────────────────────────────────────────

function load(): AppearanceConfig {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY);
    return raw ? { ...DEFAULT_APPEARANCE, ...JSON.parse(raw) } : { ...DEFAULT_APPEARANCE };
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

function save(cfg: AppearanceConfig): void {
  try { localStorage.setItem(APPEARANCE_KEY, JSON.stringify(cfg)); } catch { /* quota exceeded */ }
}

// ─── File validation ───────────────────────────────────────────────────────────

export function validateBgFile(file: File): BgUploadError | null {
  if (!BG_ALLOWED_TYPES.includes(file.type as typeof BG_ALLOWED_TYPES[number])) return "FILE_TYPE";
  if (file.size > BG_MAX_BYTES) return "FILE_SIZE";
  return null;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("PROCESS_FAILED"));
    reader.readAsDataURL(file);
  });
}

// ─── Service interface (swap for Supabase/S3 later) ───────────────────────────

export interface IAppearanceService {
  getAppearance(): AppearanceConfig;
  updateBackground(base64: string): AppearanceConfig;
  removeBackground(): AppearanceConfig;
  updateControls(partial: Partial<Omit<AppearanceConfig, "backgroundImage" | "updated_at">>): AppearanceConfig;
  resetAppearance(): AppearanceConfig;
}

// ─── Local implementation ──────────────────────────────────────────────────────

class LocalAppearanceService implements IAppearanceService {
  getAppearance(): AppearanceConfig { return load(); }

  private patch(partial: Partial<AppearanceConfig>): AppearanceConfig {
    const next: AppearanceConfig = {
      ...load(), ...partial, updated_at: new Date().toISOString(),
    };
    save(next);
    return next;
  }

  updateBackground(base64: string): AppearanceConfig {
    return this.patch({ backgroundImage: base64 });
  }

  removeBackground(): AppearanceConfig {
    return this.patch({ backgroundImage: null });
  }

  updateControls(
    partial: Partial<Omit<AppearanceConfig, "backgroundImage" | "updated_at">>
  ): AppearanceConfig {
    return this.patch(partial);
  }

  resetAppearance(): AppearanceConfig {
    const next = { ...DEFAULT_APPEARANCE, updated_at: new Date().toISOString() };
    save(next);
    return next;
  }
}

export const appearanceService: IAppearanceService = new LocalAppearanceService();
