"use client";

import { useState, useEffect, useCallback } from "react";
import { saleProductsService } from "../services";
import type { SaleProduct, CreateSaleProductInput, UpdateSaleProductInput } from "../types";

export function useSaleProducts() {
  const [products, setProducts] = useState<SaleProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      await saleProductsService.init();
      setProducts(await saleProductsService.getAll());
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (data: CreateSaleProductInput): Promise<SaleProduct> => {
    const p = await saleProductsService.create(data);
    await load();
    return p;
  }, [load]);

  const update = useCallback(async (id: string, data: UpdateSaleProductInput): Promise<SaleProduct> => {
    const p = await saleProductsService.update(id, data);
    await load();
    return p;
  }, [load]);

  const remove = useCallback(async (id: string): Promise<void> => {
    await saleProductsService.remove(id);
    await load();
  }, [load]);

  return { products, loading, refresh: load, create, update, remove };
}
