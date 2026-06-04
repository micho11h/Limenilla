"use client";

import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";

// ─── Score calculation ─────────────────────────────────────────────────────────

function calcScore(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8)            score++;
  if (/[A-Z]/.test(pw))          score++;
  if (/[0-9]/.test(pw))          score++;
  if (/[^A-Za-z0-9]/.test(pw))  score++;
  return score;
}

const BAR_COLORS = [
  "",
  "bg-red-500",
  "bg-orange-400",
  "bg-amber-400",
  "bg-emerald-500",
] as const;

const LABEL_COLORS = [
  "",
  "text-red-500",
  "text-orange-500",
  "text-amber-500 dark:text-amber-400",
  "text-emerald-600 dark:text-emerald-400",
] as const;

const LABEL_KEYS = [
  "",
  "auth.strengthWeak",
  "auth.strengthFair",
  "auth.strengthGood",
  "auth.strengthStrong",
] as const;

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  password: string;
  className?: string;
}

export function PasswordStrengthMeter({ password, className }: Props) {
  const { t } = useLanguage();
  const score = calcScore(password);

  if (!password) return null;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className={cn(
              "h-1 flex-1 rounded-full transition-all duration-300",
              n <= score ? BAR_COLORS[score] : "bg-muted"
            )}
          />
        ))}
      </div>
      <p className={cn("text-xs font-medium", LABEL_COLORS[score])}>
        {t(LABEL_KEYS[score])}
      </p>
    </div>
  );
}

/** Returns true when password meets minimum security bar (score >= 3). */
export function isPasswordStrong(password: string): boolean {
  return calcScore(password) >= 3;
}
