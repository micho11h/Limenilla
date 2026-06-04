import type { BrandingConfig, ProfileImageMap } from "../types";
import { DEFAULT_BRANDING, ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "../types";
import type { ImageUploadError } from "../types";

// ─── Storage keys ─────────────────────────────────────────────────────────────
const BRANDING_KEY = "limenilla:branding";
const PROFILES_KEY = "limenilla:profile_images";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function loadBranding(): BrandingConfig {
  try {
    const raw = localStorage.getItem(BRANDING_KEY);
    return raw ? { ...DEFAULT_BRANDING, ...JSON.parse(raw) } : { ...DEFAULT_BRANDING };
  } catch {
    return { ...DEFAULT_BRANDING };
  }
}
function saveBranding(cfg: BrandingConfig): void {
  try { localStorage.setItem(BRANDING_KEY, JSON.stringify(cfg)); } catch { /**/ }
}

function loadProfiles(): ProfileImageMap {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}
function saveProfiles(map: ProfileImageMap): void {
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(map)); } catch { /**/ }
}

// ─── File → base64 ───────────────────────────────────────────────────────────

export function validateImageFile(file: File): ImageUploadError | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as typeof ALLOWED_IMAGE_TYPES[number])) return "FILE_TYPE";
  if (file.size > MAX_IMAGE_BYTES) return "FILE_SIZE";
  return null;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("PROCESS_FAILED"));
    reader.readAsDataURL(file);
  });
}

// ─── Service interface (swap class for Supabase/Cloudinary later) ─────────────

export interface IBrandingService {
  getBranding(): BrandingConfig;
  updateShopName(name: string): BrandingConfig;
  updateLogo(base64: string): BrandingConfig;
  updateLogoDark(base64: string): BrandingConfig;
  removeLogo(): BrandingConfig;
  removeLogoDark(): BrandingConfig;
  updateFavicon(base64: string): BrandingConfig;
  removeFavicon(): BrandingConfig;
  resetBranding(): BrandingConfig;

  getProfileImage(userId: string): string | null;
  updateProfileImage(userId: string, base64: string): void;
  removeProfileImage(userId: string): void;
}

// ─── Local implementation ─────────────────────────────────────────────────────

class LocalBrandingService implements IBrandingService {
  getBranding(): BrandingConfig { return loadBranding(); }

  private patch(partial: Partial<BrandingConfig>): BrandingConfig {
    const next: BrandingConfig = { ...loadBranding(), ...partial, updated_at: new Date().toISOString() };
    saveBranding(next);
    return next;
  }

  updateShopName(name: string)      { return this.patch({ shopName: name.trim() || DEFAULT_BRANDING.shopName }); }
  updateLogo(base64: string)        { return this.patch({ logoUrl: base64 }); }
  updateLogoDark(base64: string)    { return this.patch({ logoDarkUrl: base64 }); }
  removeLogo()                      { return this.patch({ logoUrl: null }); }
  removeLogoDark()                  { return this.patch({ logoDarkUrl: null }); }
  updateFavicon(base64: string)     { return this.patch({ faviconUrl: base64 }); }
  removeFavicon()                   { return this.patch({ faviconUrl: null }); }
  resetBranding()                   { const next = { ...DEFAULT_BRANDING, updated_at: new Date().toISOString() }; saveBranding(next); return next; }

  getProfileImage(userId: string): string | null {
    return loadProfiles()[userId] ?? null;
  }
  updateProfileImage(userId: string, base64: string): void {
    const map = loadProfiles();
    map[userId] = base64;
    saveProfiles(map);
  }
  removeProfileImage(userId: string): void {
    const map = loadProfiles();
    delete map[userId];
    saveProfiles(map);
  }
}

export const brandingService: IBrandingService = new LocalBrandingService();
