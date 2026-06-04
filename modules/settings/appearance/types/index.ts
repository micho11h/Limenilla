// ─── Config ────────────────────────────────────────────────────────────────────

export type BgSize     = "cover" | "contain" | "tile";
export type BgPosition = "center" | "top" | "bottom" | "left" | "right";
export type OverlayColor = "black" | "white";

export interface AppearanceConfig {
  backgroundImage: string | null;   // base64 data URL
  backgroundSize: BgSize;
  backgroundPosition: BgPosition;
  backgroundBlur: number;           // 0–20 px
  overlayOpacity: number;           // 0–80 %
  overlayColor: OverlayColor;
  updated_at: string;
}

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  backgroundImage: null,
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundBlur: 0,
  overlayOpacity: 30,
  overlayColor: "black",
  updated_at: new Date().toISOString(),
};

// ─── Storage ───────────────────────────────────────────────────────────────────

export const APPEARANCE_KEY = "limenilla:appearance";

// ─── Upload constraints ────────────────────────────────────────────────────────

export const BG_ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const BG_MAX_BYTES     = 3 * 1024 * 1024; // 3 MB raw (≈4 MB in base64)

export type BgUploadError = "FILE_TYPE" | "FILE_SIZE" | "PROCESS_FAILED";
