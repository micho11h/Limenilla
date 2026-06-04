import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Settings2, Store, Bell, Palette, Shield, ChevronRight, Sparkles, UserCog } from "lucide-react";

export const metadata: Metadata = { title: "Settings" };

const LIVE_SECTIONS = [
  {
    icon: Palette,
    title: "Branding & Profile",
    description: "Customize your shop logo, name, favicon, and your personal profile image.",
    href: "/settings/branding",
  },
  {
    icon: Sparkles,
    title: "Appearance",
    description: "Set a custom background image and control blur, overlay, and position.",
    href: "/settings/appearance",
  },
  {
    icon: UserCog,
    title: "Account Settings",
    description: "Change your username, display name, login email, and password.",
    href: "/settings/account",
  },
];

const COMING_SOON = [
  {
    icon: Store,
    title: "Shop Information",
    description: "Update your shop name, contact info, and business details.",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Configure alerts for low stock, new orders, and system events.",
  },
  {
    icon: Shield,
    title: "Security",
    description: "Manage 2FA, session policies, and advanced access control.",
  },
];

export default function SettingsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Settings"
        description="Manage your shop preferences and application configuration."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Live sections */}
        {LIVE_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <Link key={section.title} href={section.href}>
              <Card className="group cursor-pointer transition-all hover:shadow-md hover:border-primary/40">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                        <Icon className="h-4 w-4 text-primary" />
                      </div>
                      <CardTitle className="text-sm font-semibold">{section.title}</CardTitle>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </CardHeader>
                <Separator />
                <CardContent className="pt-3">
                  <CardDescription className="text-sm leading-relaxed">{section.description}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          );
        })}

        {/* Coming soon */}
        {COMING_SOON.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.title} className="cursor-default opacity-70 transition-shadow hover:shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <CardTitle className="text-sm font-semibold">{section.title}</CardTitle>
                  </div>
                  <Badge variant="secondary" className="text-xs shrink-0">Coming soon</Badge>
                </div>
              </CardHeader>
              <Separator />
              <CardContent className="pt-3">
                <CardDescription className="text-sm leading-relaxed">{section.description}</CardDescription>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </PageContainer>
  );
}
