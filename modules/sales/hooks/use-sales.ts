"use client";

import { useState, useEffect, useCallback } from "react";
import { salesService } from "../services";
import { useNotify } from "@/lib/notifications/context";
import type { Sale, CreateSaleInput, CreateSaleResult, SalesStats } from "../types";

export function useSales() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [stats, setStats] = useState<SalesStats>({
    todaySalesCount: 0,
    todayRevenue: 0,
    totalRevenue: 0,
    bestSeller: null,
    lowStockCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const notify = useNotify();

  const load = useCallback(async () => {
    try {
      const [s, st] = await Promise.all([salesService.getAll(), salesService.getStats()]);
      setSales(s);
      setStats(st);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createSale = useCallback(async (input: CreateSaleInput): Promise<CreateSaleResult> => {
    const result = await salesService.create(input);

    for (const p of result.lowStockProducts) {
      if (p.quantity <= 0) {
        notify({ type: "error", title: "Out of Stock", message: `"${p.name}" is now out of stock.`, href: "/sales/products" });
      } else {
        notify({ type: "warning", title: "Low Stock Alert", message: `"${p.name}" is running low — only ${p.quantity} ${p.unit}(s) remaining.`, href: "/sales/products" });
      }
    }

    await load();
    return result;
  }, [load, notify]);

  return { sales, stats, loading, refresh: load, createSale };
}
