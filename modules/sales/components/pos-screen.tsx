"use client";

import { useState, useMemo } from "react";
import { Search, Plus, Minus, Trash2, ShoppingCart, CheckCircle2, Loader2, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { useSaleProducts } from "../hooks/use-sale-products";
import { useSales } from "../hooks/use-sales";
import { SalesStatsCards } from "./sales-stats-cards";
import type { SaleProduct } from "../types";
import { CATEGORY_EMOJI } from "../types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { invoiceService } from "@/modules/invoices/services";
import type { Invoice } from "@/modules/invoices/types";
import { InvoiceDialog } from "@/modules/invoices/components/invoice-dialog";

// ─── Cart types ───────────────────────────────────────────────────────────────
interface CartItem { product: SaleProduct; quantity: number; }

// ─── Currency formatter ───────────────────────────────────────────────────────
function useFmt() {
  const { locale } = useLanguage();
  return (n: number) =>
    new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-US", { style: "currency", currency: "SAR", maximumFractionDigits: 2 }).format(n);
}

// ─── Product card ─────────────────────────────────────────────────────────────
function ProductCard({ product, inCart, onAdd }: { product: SaleProduct; inCart: number; onAdd: () => void }) {
  const { t } = useLanguage();
  const fmt = useFmt();
  const emoji = CATEGORY_EMOJI[product.category] ?? "🛍️";
  const isOut = product.status === "out_of_stock" || product.quantity === 0;
  const isLow = !isOut && product.quantity <= product.min_quantity;

  return (
    <button
      onClick={onAdd}
      disabled={isOut}
      className={cn(
        "group relative flex flex-col rounded-xl border bg-card p-4 text-start transition-all",
        "hover:shadow-md hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isOut && "opacity-50 cursor-not-allowed hover:shadow-none hover:border-border",
        inCart > 0 && "border-primary/60 bg-primary/5"
      )}
    >
      {/* Cart count badge */}
      {inCart > 0 && (
        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
          {inCart}
        </span>
      )}

      {/* Emoji / image */}
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-2xl">
        {product.image_url
          ? <img src={product.image_url} alt={product.name} className="h-10 w-10 rounded object-cover" />
          : emoji}
      </div>

      <p className="text-sm font-semibold leading-tight line-clamp-2">{product.name}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{product.category}</p>

      <div className="mt-2 flex items-end justify-between gap-1">
        <span className="text-base font-bold text-primary">{fmt(product.price)}</span>
        {isOut
          ? <Badge variant="destructive" className="text-[10px] px-1.5 py-0">{t("sales.statusOutOfStock")}</Badge>
          : isLow
            ? <Badge className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800">{t("sales.lowStock")} ({product.quantity})</Badge>
            : <span className="text-xs text-muted-foreground">{t("sales.stock")}: {product.quantity}</span>
        }
      </div>
    </button>
  );
}

// ─── Cart item row ────────────────────────────────────────────────────────────
function CartRow({ item, onQty, onRemove, fmt }: { item: CartItem; onQty: (delta: number) => void; onRemove: () => void; fmt: (n: number) => string }) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center gap-2 py-2.5 border-b last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-tight truncate">{item.product.name}</p>
        <p className="text-xs text-muted-foreground">{fmt(item.product.price)} × {item.quantity}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => onQty(-1)}>
          <Minus className="h-3 w-3" />
        </Button>
        <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
        <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => onQty(1)} disabled={item.quantity >= item.product.quantity}>
          <Plus className="h-3 w-3" />
        </Button>
      </div>
      <span className="w-16 shrink-0 text-end text-sm font-semibold tabular-nums">{fmt(item.product.price * item.quantity)}</span>
      <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/70 hover:text-destructive" onClick={onRemove}>
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

// ─── Main POS component ───────────────────────────────────────────────────────
export function PosScreen() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const fmt = useFmt();
  const { products, loading: productsLoading } = useSaleProducts();
  const { stats, createSale } = useSales();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [mobileView, setMobileView] = useState<"products" | "cart">("products");
  const [pendingInvoice, setPendingInvoice] = useState<Invoice | null>(null);

  // ── Derived values ──────────────────────────────────────────────────────────
  const categories = useMemo(() => {
    const cats = [...new Set(products.map((p) => p.category))];
    return ["all", ...cats];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) =>
      (category === "all" || p.category === category) &&
      (p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
    );
  }, [products, search, category]);

  const cartTotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  // ── Cart ops ────────────────────────────────────────────────────────────────
  function addToCart(product: SaleProduct) {
    setCart((prev) => {
      const ex = prev.find((i) => i.product.id === product.id);
      if (ex) {
        if (ex.quantity >= product.quantity) { toast.error(`${t("sales.errorInsufficientStock")} (${product.quantity} ${t(`sales.unit_${product.unit}`)})`); return prev; }
        return prev.map((i) => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function setQty(productId: string, delta: number) {
    setCart((prev) =>
      prev.map((i) => {
        if (i.product.id !== productId) return i;
        const next = i.quantity + delta;
        if (next <= 0) return i;
        if (next > i.product.quantity) { toast.error(t("sales.errorMaxStock")); return i; }
        return { ...i, quantity: next };
      })
    );
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }

  async function handleConfirmSale() {
    if (cart.length === 0) { toast.error(t("sales.errorEmptyCart")); return; }
    setSubmitting(true);
    try {
      const result = await createSale({
        items: cart.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        employee_id:   user?.id ?? "unknown",
        employee_name: user?.full_name ?? "Unknown",
        note: note || undefined,
      });
      // Auto-generate invoice
      const invoice = await invoiceService.create({
        sale_id:       result.sale.id,
        employee_id:   user?.id ?? "unknown",
        employee_name: user?.full_name ?? "Unknown",
        items:         result.sale.items,
        subtotal:      result.sale.subtotal,
        note:          note || undefined,
      });
      setPendingInvoice(invoice);
      setCart([]);
      setNote("");
      toast.success(t("sales.saleCompleted"));
      setMobileView("products");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error";
      if (msg.startsWith("INSUFFICIENT_STOCK:")) {
        const [, name, qty, unit] = msg.split(":");
        toast.error(`${name}: ${t("sales.errorInsufficientStock")} (${qty} ${unit})`);
      } else {
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  }

  // ── Layout ──────────────────────────────────────────────────────────────────
  return (
    <PageContainer>
      <PageHeader title={t("sales.posTitle")} description={t("sales.posDescription")} />

      {/* Stats */}
      <SalesStatsCards stats={stats} />

      {/* Mobile tab toggle */}
      <div className="flex rounded-lg border overflow-hidden lg:hidden mt-4">
        <button onClick={() => setMobileView("products")} className={cn("flex-1 py-2 text-sm font-medium transition-colors", mobileView === "products" ? "bg-primary text-primary-foreground" : "bg-muted/40 text-muted-foreground")}>
          {t("sales.products")}
        </button>
        <button onClick={() => setMobileView("cart")} className={cn("flex-1 py-2 text-sm font-medium transition-colors relative", mobileView === "cart" ? "bg-primary text-primary-foreground" : "bg-muted/40 text-muted-foreground")}>
          {t("sales.cart")}
          {cartCount > 0 && <span className="ms-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">{cartCount}</span>}
        </button>
      </div>

      {/* POS layout */}
      <div className="mt-4 flex gap-4 flex-col lg:flex-row">

        {/* ── Products panel ──────────────────────────────────────────────── */}
        <div className={cn("flex-1 min-w-0 flex flex-col gap-4", mobileView === "cart" && "hidden lg:flex")}>
          {/* Search + category filter */}
          <div className="flex gap-2 flex-col sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("sales.searchPlaceholder")} className="ps-9" />
            </div>
          </div>
          {/* Category tabs */}
          <div className="flex gap-1.5 flex-wrap">
            {categories.map((cat) => (
              <button key={cat} onClick={() => setCategory(cat)} className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors border", category === cat ? "bg-primary text-primary-foreground border-primary" : "bg-muted/50 text-muted-foreground border-transparent hover:border-border")}>
                {cat === "all" ? t("sales.allCategories") : `${CATEGORY_EMOJI[cat] ?? ""} ${cat}`}
              </button>
            ))}
          </div>
          {/* Product grid */}
          {productsLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <ShoppingCart className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">{t("sales.noProducts")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} inCart={cart.find((i) => i.product.id === p.id)?.quantity ?? 0} onAdd={() => addToCart(p)} />
              ))}
            </div>
          )}
        </div>

        {/* ── Cart panel ──────────────────────────────────────────────────── */}
        <div className={cn("lg:w-80 shrink-0 flex flex-col gap-3", mobileView === "products" && "hidden lg:flex")}>
          <div className="rounded-xl border bg-card flex flex-col" style={{ minHeight: "480px" }}>
            {/* Cart header */}
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div className="flex items-center gap-2">
                <ReceiptText className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-sm">{t("sales.currentSale")}</h3>
              </div>
              {cart.length > 0 && (
                <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setCart([])}>
                  {t("sales.clearCart")}
                </Button>
              )}
            </div>

            {/* Cart items */}
            {cart.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
                <ShoppingCart className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">{t("sales.emptyCart")}</p>
                <p className="text-xs text-muted-foreground/60">{t("sales.emptyCartDescription")}</p>
              </div>
            ) : (
              <ScrollArea className="flex-1 px-4">
                {cart.map((item) => (
                  <CartRow key={item.product.id} item={item} onQty={(d) => setQty(item.product.id, d)} onRemove={() => removeFromCart(item.product.id)} fmt={fmt} />
                ))}
              </ScrollArea>
            )}

            {/* Cart footer */}
            <div className="border-t p-4 space-y-3">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("sales.notePlaceholder")}
                rows={2}
                className="text-xs resize-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{t("sales.total")}</span>
                <span className="text-lg font-bold text-primary">{fmt(cartTotal)}</span>
              </div>
              <Button className="w-full gap-2" size="lg" onClick={handleConfirmSale} disabled={submitting || cart.length === 0}>
                {submitting
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <CheckCircle2 className="h-4 w-4" />}
                {submitting ? t("sales.processing") : t("sales.completeSale")}
              </Button>
            </div>
          </div>
        </div>
      </div>
      {/* Invoice dialog */}
      {pendingInvoice && (
        <InvoiceDialog
          invoice={pendingInvoice}
          open={!!pendingInvoice}
          onClose={() => setPendingInvoice(null)}
        />
      )}
    </PageContainer>
  );
}
