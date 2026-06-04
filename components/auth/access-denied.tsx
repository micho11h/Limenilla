"use client";

import { ShieldOff, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/context";
import { Button } from "@/components/ui/button";

export function AccessDenied() {
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
        <ShieldOff className="h-10 w-10 text-destructive" />
      </div>
      <div className="max-w-sm">
        <h2 className="text-xl font-semibold text-foreground">
          {t("auth.accessDeniedTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("auth.accessDeniedDescription")}
        </p>
      </div>
      <Button variant="outline" onClick={() => router.back()}>
        <ArrowLeft className="me-2 h-4 w-4" />
        {t("auth.goBack")}
      </Button>
    </div>
  );
}
