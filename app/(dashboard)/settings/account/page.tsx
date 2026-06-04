import type { Metadata } from "next";
import { AccountSettingsClient } from "@/modules/settings/account/components/account-settings-client";

export const metadata: Metadata = { title: "Account Settings | Limenilla" };

export default function AccountSettingsPage() {
  return <AccountSettingsClient />;
}
