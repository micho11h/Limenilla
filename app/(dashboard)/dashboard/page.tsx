import type { Metadata } from "next";
import { AnalyticsDashboard } from "@/modules/analytics/components/analytics-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return <AnalyticsDashboard />;
}
