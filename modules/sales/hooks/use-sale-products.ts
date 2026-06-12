"use client";

import { useState, useEffect, useCallback } from "react";
import { saleProductsService } from "../services";
import type { SaleProduct, CreateSaleProductInput, UpdateSaleProductInput } from "../types";

export function useSaleProducts() {
  const [products, setProducts] = useState<SaleProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProducts = useCallback(async () => {
    await saleProductsService.init();
    return saleProductsService.getAll();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setProducts(await fetchProducts());
    } catch (err) {
      console.error("[useSaleProducts] Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  }, [fetchProducts]);

  useEffect(() => { load(); }, [load]);

  const refresh = useCallback(async () => {
    setProducts(await fetchProducts());
  }, [fetchProducts]);

  const create = useCallback(async (data: CreateSaleProductInput): Promise<SaleProduct> => {
    const p = await saleProductsService.create(data);
    await refresh();
    return p;
  }, [refresh]);

  const update = useCallback(async (id: string, data: UpdateSaleProductInput): Promise<SaleProduct> => {
    const p = await saleProductsService.update(id, data);
    await refresh();
    return p;
  }, [refresh]);

  const remove = useCallback(async (id: string): Promise<void> => {
    await saleProductsService.remove(id);
    await refresh();
  }, [refresh]);

  return { products, loading, refresh: load, create, update, remove };
}
