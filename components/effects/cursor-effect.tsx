"use client";

/**
 * CursorEffect — premium ambient cursor for non-touch, non-reduced-motion devices.
 *
 * Architecture:
 *  • Two layers:
 *      1. Precise dot    — tracks raw mouse coords via MotionValue (zero React renders on move)
 *      2. Glow ring      — follows dot via useSpring (creates trailing lag, GPU-only transform)
 *  • Hover detection  — single `pointerover` event-delegate on document (no per-element listeners)
 *  • Click ripple     — AnimatePresence-driven expanding ring, one per click
 *  • Idle fade-out    — ring + dot fade after 3 s of no movement, reappear instantly on next move
 *  • Theme-aware      — reads resolvedTheme to pick correct HSL glow values
 *  • Accessibility    — completely disabled when prefers-reduced-motion is set
 *  • Touch safety     — completely disabled on touch-primary devices
 *  • Hydration safe   — returns null until first client-side effect confirms desktop + motion OK
 */

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  AnimatePresence,
} from "framer-motion";
import { useTheme } from "next-themes";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Ripple {
  id: number;
  x: number;
  y: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

/** Elements whose boundaries trigger the "hover" cursor enlargement */
const INTERACTIVE = 'button, a, input, select, textarea, [role="button"], label';

/** Spring config for the trailing glow ring */
const SPRING = { damping: 28, stiffness: 280, mass: 0.55 } as const;

// ─── Component ────────────────────────────────────────────────────────────────

export function CursorEffect() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // Whether to render at all (set once on mount after capability check)
  const [enabled, setEnabled] = useState(false);

  // Discrete UI states — only these cause React re-renders (not mouse moves)
  const [isVisible, setIsVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  // Refs to avoid stale closure reads inside event handlers
  const isVisibleRef = useRef(false);
  const isHoveringRef = useRef(false);
  const rippleIdRef = useRef(0);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Motion values ───────────────────────────────────────────────────────────
  // Position driven by MotionValues → Framer Motion updates the DOM directly
  // without going through the React render cycle at all.
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);

  // Glow ring lags behind the dot with a spring → visible trailing effect
  const glowX = useSpring(mouseX, SPRING);
  const glowY = useSpring(mouseY, SPRING);

  // ── Mount-time capability detection ────────────────────────────────────────
  useEffect(() => {
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (isTouch || prefersReduced) return; // leave native cursor intact

    setEnabled(true);
    document.documentElement.classList.add("custom-cursor");

    return () => {
      document.documentElement.classList.remove("custom-cursor");
    };
  }, []);

  // ── Event listeners (only when enabled) ────────────────────────────────────
  useEffect(() => {
    if (!enabled) return;

    // ── Mouse move — update MotionValues, manage idle timer ────────────────
    function onMove(e: MouseEvent) {
      // Setting MotionValues never triggers a React re-render
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);

      if (!isVisibleRef.current) {
        isVisibleRef.current = true;
        setIsVisible(true);
      }

      // Idle fade-out: hide after 3 s of no movement
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        isVisibleRef.current = false;
        setIsVisible(false);
      }, 3000);
    }

    // ── Mouse leaves the viewport ──────────────────────────────────────────
    function onLeave() {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      isVisibleRef.current = false;
      setIsVisible(false);
    }

    // ── Hover detection via event delegation (no per-element listeners) ────
    function onOver(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      const hit = !!(e.target as HTMLElement).closest(INTERACTIVE);
      if (hit !== isHoveringRef.current) {
        isHoveringRef.current = hit;
        setIsHovering(hit);
      }
    }

    // ── Click ripple ───────────────────────────────────────────────────────
    function onClick(e: MouseEvent) {
      const id = ++rippleIdRef.current;
      setRipples((prev) => [...prev, { id, x: e.clientX, y: e.clientY }]);
      // Auto-remove after animation completes
      setTimeout(
        () => setRipples((prev) => prev.filter((r) => r.id !== id)),
        700
      );
    }

    document.addEventListener("mousemove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("click", onClick, { passive: true });

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("click", onClick);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [enabled, mouseX, mouseY]);

  // ── Bail out on server / touch / reduced-motion ──────────────────────────
  if (!enabled) return null;

  // ── Theme-aware glow colours ─────────────────────────────────────────────
  // Light mode primary: hsl(35 90% 46%)   Dark mode primary: hsl(38 95% 55%)
  const H = isDark ? "38 95% 55%" : "35 90% 46%";
  const glowLow  = isDark ? 0.25 : 0.18;
  const glowHigh = isDark ? 0.42 : 0.35;

  return (
    <>
      {/* ── Glow ring — spring-based trailing layer ─────────────────────── */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[9998]"
        style={{
          x: glowX,
          y: glowY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{ opacity: isVisible ? 1 : 0 }}
        transition={{ opacity: { duration: 0.5, ease: "easeOut" } }}
      >
        <motion.div
          className="rounded-full border"
          animate={isHovering ? "hover" : "rest"}
          variants={{
            rest: {
              width: 26,
              height: 26,
              backgroundColor: `hsl(${H} / 0.05)`,
              borderColor: `hsl(${H} / 0.26)`,
              boxShadow: [
                `0 0 8px  hsl(${H} / ${glowLow})`,
                `0 0 3px  hsl(${H} / 0.08)`,
              ].join(", "),
            },
            hover: {
              width: 42,
              height: 42,
              backgroundColor: `hsl(${H} / 0.09)`,
              borderColor: `hsl(${H} / 0.50)`,
              boxShadow: [
                `0 0 18px hsl(${H} / ${glowHigh})`,
                `0 0 7px  hsl(${H} / 0.18)`,
              ].join(", "),
            },
          }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        />
      </motion.div>

      {/* ── Precise dot — no spring, tracks mouse exactly ───────────────── */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[9999]"
        style={{
          x: mouseX,
          y: mouseY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{ opacity: isVisible ? 1 : 0 }}
        transition={{ opacity: { duration: 0.15, ease: "easeOut" } }}
      >
        <motion.div
          className="rounded-full"
          animate={isHovering ? "hover" : "rest"}
          variants={{
            rest: {
              width: 5,
              height: 5,
              backgroundColor: `hsl(${H} / 0.92)`,
              boxShadow: `0 0 5px hsl(${H} / 0.80)`,
            },
            hover: {
              width: 3,
              height: 3,
              backgroundColor: `hsl(${H} / 0.65)`,
              boxShadow: `0 0 5px hsl(${H} / 0.55)`,
            },
          }}
          transition={{ duration: 0.12, ease: "easeOut" }}
        />
      </motion.div>

      {/* ── Click ripple — one per click, auto-removed after animation ──── */}
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.div
            key={r.id}
            aria-hidden
            className="pointer-events-none fixed top-0 left-0 z-[9997] rounded-full"
            style={{
              x: r.x,
              y: r.y,
              translateX: "-50%",
              translateY: "-50%",
              border: `1px solid hsl(${H} / 0.38)`,
            }}
            initial={{ width: 0, height: 0, opacity: 0.6 }}
            animate={{ width: 68, height: 68, opacity: 0 }}
            exit={{}}
            transition={{
              duration: 0.52,
              ease: [0.25, 0.46, 0.45, 0.94],
            }}
          />
        ))}
      </AnimatePresence>
    </>
  );
}
