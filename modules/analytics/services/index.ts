import { createClient } from "@/lib/supabase/client";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

// ─── Types (unchanged — keep UI compatibility) ────────────────────────────────

export type DateRange = "today" | "7d" | "30d" | "90d";

export interface DailyData    { label: string; revenue: number; orders: number; }
export interface ProductStat  { id: string; name: string; category: string; unitsSold: number; revenue: number; trendPct: number; }
export interface CategoryStat { name: string; value: number; color: string; }
export interface EmployeeStat { name: string; salesCount: number; revenue: number; avgSale: number; }
export interface Insight       { type: "success" | "warning" | "info"; icon: string; title: string; body: string; }

export interface AnalyticsData {
  periodRevenue:   number;
  prevRevenue:     number;
  periodOrders:    number;
  prevOrders:      number;
  todayRevenue:    number;
  totalRevenue:    number;
  avgOrderValue:   number;
  lowStockCount:   number;
  outOfStockCount: number;
  activeEmployees: number;
  bestSellerName:  string;
  dailyData:       DailyData[];
  topProducts:     ProductStat[];
  allProducts:     ProductStat[];
  categoryDist:    CategoryStat[];
  employeePerf:    EmployeeStat[];
  insights:        Insight[];
}

// ─── Category colours ─────────────────────────────────────────────────────────

const CAT_COLORS: Record<string, string> = {
  Baklava: "#f59e0b", Kunafa: "#f97316", Chocolates: "#a16207",
  Cakes: "#ec4899", Cookies: "#10b981", Candy: "#8b5cf6", Other: "#6b7280",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getRangeBounds(range: DateRange) {
  const now = new Date();
  const end = new Date(now); end.setHours(23, 59, 59, 999);
  let start = new Date(now);
  let days = 0;
  switch (range) {
    case "today": start.setHours(0, 0, 0, 0); days = 1; break;
    case "7d":    start.setDate(start.getDate() - 6);  start.setHours(0,0,0,0); days = 7;  break;
    case "30d":   start.setDate(start.getDate() - 29); start.setHours(0,0,0,0); days = 30; break;
    case "90d":   start.setDate(start.getDate() - 89); start.setHours(0,0,0,0); days = 90; break;
  }
  const prevEnd   = new Date(start); prevEnd.setMilliseconds(-1);
  const prevStart = new Date(prevEnd); prevStart.setDate(prevStart.getDate() - (days - 1)); prevStart.setHours(0,0,0,0);
  return { start, end, prevStart, prevEnd };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildDailyData(sales: any[], range: DateRange, start: Date, end: Date): DailyData[] {
  if (range === "today") {
    return Array.from({ length: 24 }, (_, h) => {
      const label  = `${String(h).padStart(2, "0")}:00`;
      const bucket = sales.filter(s => new Date(s.created_at).getHours() === h);
      return { label, revenue: bucket.reduce((a: number, s: { subtotal: number }) => a + s.subtotal, 0), orders: bucket.length };
    });
  }
  const result: DailyData[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    const ds = cur.toDateString();
    const bucket = sales.filter(s => new Date(s.created_at).toDateString() === ds);
    let label: string;
    if (range === "7d")       label = cur.toLocaleDateString("en", { weekday: "short" });
    else                      label = cur.toLocaleDateString("en", { day: "2-digit", month: "short" });
    result.push({ label, revenue: bucket.reduce((a: number, s: { subtotal: number }) => a + s.subtotal, 0), orders: bucket.length });
    cur.setDate(cur.getDate() + 1);
  }
  return result;
}

// ─── Main async compute ───────────────────────────────────────────────────────

export async function computeAnalytics(range: DateRange): Promise<AnalyticsData> {
  const { start, end, prevStart, prevEnd } = getRangeBounds(range);

  const today    = new Date(); today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  // Fetch in parallel
  const [salesRes, productsRes, employeesRes] = await Promise.all([
    q().from("sales")
      .select("id, subtotal, employee_name, created_at, sale_items(product_id, product_name, category, quantity, total)")
      .gte("created_at", prevStart.toISOString())
      .order("created_at", { ascending: true }),
    q().from("sale_products").select("id, name, category, unit, price, quantity, min_quantity"),
    q().from("employees").select("full_name, status"),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allSales:  any[] = salesRes.data   ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products:  any[] = productsRes.data ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const employees: any[] = employeesRes.data ?? [];

  const current    = allSales.filter(s => { const d = new Date(s.created_at); return d >= start && d <= end; });
  const prev       = allSales.filter(s => { const d = new Date(s.created_at); return d >= prevStart && d <= prevEnd; });
  const todaySales = allSales.filter(s => { const d = new Date(s.created_at); return d >= today && d <= todayEnd; });

  // KPIs
  const periodRevenue  = current.reduce((a: number, s: { subtotal: number }) => a + s.subtotal, 0);
  const prevRevenue    = prev.reduce((a: number, s: { subtotal: number }) => a + s.subtotal, 0);
  const periodOrders   = current.length;
  const prevOrders     = prev.length;
  const totalRevenue   = allSales.reduce((a: number, s: { subtotal: number }) => a + s.subtotal, 0);
  const todayRevenue   = todaySales.reduce((a: number, s: { subtotal: number }) => a + s.subtotal, 0);
  const avgOrderValue  = periodOrders > 0 ? periodRevenue / periodOrders : 0;
  const lowStockCount  = products.filter((p: { quantity: number; min_quantity: number }) => p.quantity > 0 && p.quantity <= p.min_quantity).length;
  const outOfStockCount = products.filter((p: { quantity: number }) => p.quantity <= 0).length;
  const activeEmployees = employees.filter((e: { status: string }) => e.status === "active").length;

  // Product stats
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const productTally: Record<string, { name: string; category: string; unitsSold: number; revenue: number }> = {};
  const prevProductTally: Record<string, number> = {};

  for (const s of current)
    for (const item of (s.sale_items ?? [])) {
      if (!productTally[item.product_id])
        productTally[item.product_id] = { name: item.product_name, category: item.category, unitsSold: 0, revenue: 0 };
      productTally[item.product_id].unitsSold += item.quantity;
      productTally[item.product_id].revenue   += item.total;
    }

  for (const s of prev)
    for (const item of (s.sale_items ?? []))
      prevProductTally[item.product_id] = (prevProductTally[item.product_id] ?? 0) + item.quantity;

  const allProductStats: ProductStat[] = Object.entries(productTally).map(([id, d]) => {
    const prevQty  = prevProductTally[id] ?? 0;
    const trendPct = prevQty > 0 ? Math.round(((d.unitsSold - prevQty) / prevQty) * 100) : (d.unitsSold > 0 ? 100 : 0);
    return { id, ...d, trendPct };
  }).sort((a, b) => b.revenue - a.revenue);

  const topProducts    = allProductStats.slice(0, 7);
  const bestSellerName = allProductStats[0]?.name ?? "—";

  // Category distribution
  const catTally: Record<string, number> = {};
  for (const s of current)
    for (const item of (s.sale_items ?? []))
      catTally[item.category] = (catTally[item.category] ?? 0) + item.total;

  const categoryDist: CategoryStat[] = Object.entries(catTally)
    .map(([name, value]) => ({ name, value, color: CAT_COLORS[name] ?? "#6b7280" }))
    .sort((a, b) => b.value - a.value);

  // Employee performance
  const empTally: Record<string, { salesCount: number; revenue: number }> = {};
  for (const s of current) {
    const k = s.employee_name;
    if (!empTally[k]) empTally[k] = { salesCount: 0, revenue: 0 };
    empTally[k].salesCount++;
    empTally[k].revenue += s.subtotal;
  }
  const employeePerf: EmployeeStat[] = Object.entries(empTally)
    .map(([name, d]) => ({ name, ...d, avgSale: d.salesCount > 0 ? d.revenue / d.salesCount : 0 }))
    .sort((a, b) => b.revenue - a.revenue);

  // Insights
  const insights: Insight[] = [];
  const revGrowth = prevRevenue > 0 ? ((periodRevenue - prevRevenue) / prevRevenue) * 100 : 0;

  if (topProducts.length > 0) {
    const top = topProducts[0];
    insights.push({ type: "success", icon: "Trophy", title: `${top.name} leads in sales`, body: `${top.unitsSold} units sold, generating SAR ${top.revenue.toFixed(0)} in revenue.` });
  }
  if (revGrowth > 3) {
    insights.push({ type: "success", icon: "TrendingUp", title: `Revenue up ${revGrowth.toFixed(0)}%`, body: `You earned SAR ${periodRevenue.toFixed(0)} this period, beating the previous by ${revGrowth.toFixed(0)}%.` });
  } else if (revGrowth < -3) {
    insights.push({ type: "warning", icon: "TrendingDown", title: `Revenue down ${Math.abs(revGrowth).toFixed(0)}%`, body: `Consider reviewing pricing or running a promotion to boost sales.` });
  }
  if (lowStockCount > 0) {
    insights.push({ type: "warning", icon: "AlertTriangle", title: `${lowStockCount} product${lowStockCount > 1 ? "s" : ""} running low`, body: `Restock before inventory runs out to avoid missed sales.` });
  }
  if (employeePerf.length > 0) {
    const top = employeePerf[0];
    insights.push({ type: "info", icon: "Star", title: `${top.name} is your top seller`, body: `${top.salesCount} transactions totaling SAR ${top.revenue.toFixed(0)}.` });
  }
  if (range !== "today" && periodOrders > 0) {
    const peakDay = buildDailyData(current, range, start, end).reduce((m, d) => d.revenue > m.revenue ? d : m, { label: "", revenue: 0, orders: 0 });
    if (peakDay.label) insights.push({ type: "info", icon: "Calendar", title: `Peak: ${peakDay.label}`, body: `SAR ${peakDay.revenue.toFixed(0)} — your highest revenue day this period.` });
  }

  return {
    periodRevenue, prevRevenue, periodOrders, prevOrders,
    todayRevenue, totalRevenue, avgOrderValue,
    lowStockCount, outOfStockCount, activeEmployees, bestSellerName,
    dailyData: buildDailyData(current, range, start, end),
    topProducts, allProducts: allProductStats,
    categoryDist, employeePerf, insights,
  };
}

// Kept for backward compat — no-op now that data lives in Supabase
export function seedHistoricalSalesIfEmpty(): void { /* no-op */ }
