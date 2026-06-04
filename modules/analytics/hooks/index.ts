"use client";

import { useState, useEffect, useCallback } from "react";
import { computeAnalytics } from "../services";
import type { AnalyticsData, DateRange } from "../services";

// ─── Main analytics hook ──────────────────────────────────────────────────────

export function useAnalytics(range: DateRange) {
  const [data, setData]       = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try { setData(await computeAnalytics(range)); }
    catch { /* errors are silent; UI shows empty state */ }
    finally { setLoading(false); }
  }, [range]);

  useEffect(() => { refresh(); }, [refresh]);

  return { data, loading, refresh };
}

// ─── Animated counter hook ────────────────────────────────────────────────────

export function useAnimatedCounter(target: number, duration = 900): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (target === 0) { setValue(0); return; }
    setValue(0);
    const startTime = performance.now();
    let raf: number;

    const animate = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}
