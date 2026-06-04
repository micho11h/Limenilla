import type { Metadata } from "next";
import { AppearanceSettingsClient } from "@/modules/settings/appearance/components/appearance-settings-client";

export const metadata: Metadata = { title: "Appearance" };

export default function AppearancePage() {
  return <AppearanceSettingsClient />;
}
