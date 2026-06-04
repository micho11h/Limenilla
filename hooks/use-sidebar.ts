"use client";

import { useState, useEffect, useCallback } from "react";

const SIDEBAR_KEY = "sidebar-collapsed";

export function useSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(SIDEBAR_KEY);
    if (saved !== null) {
      setCollapsed(JSON.parse(saved));
    }
  }, []);

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const expand = useCallback(() => {
    setCollapsed(false);
    localStorage.setItem(SIDEBAR_KEY, JSON.stringify(false));
  }, []);

  const collapse = useCallback(() => {
    setCollapsed(true);
    localStorage.setItem(SIDEBAR_KEY, JSON.stringify(true));
  }, []);

  return { collapsed, toggle, expand, collapse, mounted };
}
