"use client";

import { useState, useEffect } from "react";
import { useAppearance } from "@/modules/settings/appearance/context";

// ─── CSS position map ─────────────────────────────────────────────────────────

const POS_MAP: Record<string, string> = {
  center: "center center",
  top:    "center top",
  bottom: "center bottom",
  left:   "left center",
  right:  "right center",
};

// ─── Stable SSR fallback ──────────────────────────────────────────────────────
// Rendered on server AND during client first pass (before useEffect).
// Must produce byte-for-byte identical HTML to avoid hydration mismatch.
// No dynamic values, no style objects that could differ.

function SsrFallback() {
  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{ zIndex: -10, opacity: 0 }}
      aria-hidden="true"
    />
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function BackgroundLayer() {
  // ── mounted guard ─────────────────────────────────────────────────────────
  // useState(false) renders identically on server and client first pass.
  // useEffect only runs on the client, so `mounted` becomes true only after
  // React has successfully hydrated the server HTML.
  const [mounted, setMounted] = useState(false);
  const { appearance } = useAppearance();

  useEffect(() => {
    setMounted(true);
  }, []);

  // ── data-has-bg attribute ─────────────────────────────────────────────────
  // Must be inside a useEffect (client-only DOM mutation).
  // Gated on `mounted` so it never fires before hydration completes.
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    const hasImage = !!appearance.backgroundImage;
    if (hasImage) {
      root.setAttribute("data-has-bg", "true");
    } else {
      root.removeAttribute("data-has-bg");
    }
  }, [mounted, appearance.backgroundImage]);

  // Before mount: render the stable SSR fallback.
  // This output matches the server HTML exactly → no hydration error.
  if (!mounted) return <SsrFallback />;

  // ── After mount: full dynamic rendering ──────────────────────────────────
  // From here down we are guaranteed to be running on the client only,
  // so localStorage values, dynamic styles, and transitions are all safe.

  const {
    backgroundImage, backgroundSize, backgroundPosition,
    backgroundBlur, overlayOpacity, overlayColor,
  } = appearance;

  const hasImage = !!backgroundImage;
  const bgRepeat = backgroundSize === "tile" ? "repeat" : "no-repeat";
  const bgSize   = backgroundSize === "tile" ? "auto" : backgroundSize;
  const bgPos    = POS_MAP[backgroundPosition] ?? "center center";
  const blurPx   = backgroundBlur > 0 ? backgroundBlur : 0;
  const overlay  = overlayColor === "black"
    ? `rgba(0,0,0,${(overlayOpacity / 100).toFixed(2)})`
    : `rgba(255,255,255,${(overlayOpacity / 100).toFixed(2)})`;

  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{
        zIndex: -10,
        opacity: hasImage ? 1 : 0,
        transition: "opacity 0.5s ease",
      }}
      aria-hidden="true"
    >
      {/* ── Image layer ──────────────────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          // Explicit "none" instead of undefined — undefined omits the CSS
          // property entirely, which can differ from an explicit "none" value
          // and trigger unnecessary reconciliation.
          backgroundImage: hasImage ? `url(${backgroundImage})` : "none",
          backgroundSize: bgSize,
          backgroundRepeat: bgRepeat,
          backgroundPosition: bgPos,
          filter: blurPx > 0 ? `blur(${blurPx}px)` : "none",
          transform: blurPx > 0 ? "scale(1.08)" : "scale(1)",
          transition: "filter 0.4s ease, transform 0.4s ease",
          willChange: "filter, transform",
        }}
      />

      {/* ── Overlay ──────────────────────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: overlayOpacity > 0 ? overlay : "transparent",
          transition: "background-color 0.3s ease",
        }}
      />
    </div>
  );
}
