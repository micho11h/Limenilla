"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n/context";
import { NotificationProvider } from "@/lib/notifications/context";
import { AuthProvider } from "@/modules/auth/context";
import { BrandingProvider } from "@/modules/settings/branding/context";
import { AppearanceProvider } from "@/modules/settings/appearance/context";
import { BackgroundLayer } from "@/components/layout/background-layer";

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <LanguageProvider>
      <AppearanceProvider>
      <BrandingProvider>
      <AuthProvider>
      <NotificationProvider>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delayDuration={200}>
            <BackgroundLayer />
            {children}
          </TooltipProvider>
        </ThemeProvider>
      </NotificationProvider>
      </AuthProvider>
      </BrandingProvider>
      </AppearanceProvider>
    </LanguageProvider>
  );
}
