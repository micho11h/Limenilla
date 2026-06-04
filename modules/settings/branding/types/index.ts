// ─── Core config ──────────────────────────────────────────────────────────────

export interface BrandingConfig {
  shopName: string;
  logoUrl: string | null;        // base64 or external URL
  logoDarkUrl: string | null;    // optional dark-mode variant
  faviconUrl: string | null;     // base64 or URL
  updated_at: string;
}

export const DEFAULT_BRANDING: BrandingConfig = {
  shopName: "Limenilla",
  logoUrl: null,
  logoDarkUrl: null,
  faviconUrl: null,
  updated_at: new Date().toISOString(),
};

// ─── Profile images ────────────────────────────────────────────────────────────

/** userId → base64 data URL */
export type ProfileImageMap = Record<string, string>;

// ─── Upload validation ─────────────────────────────────────────────────────────

export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

export type ImageUploadError = "FILE_TYPE" | "FILE_SIZE" | "PROCESS_FAILED";
