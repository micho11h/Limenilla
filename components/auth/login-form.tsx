"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Loader2, Cookie, Globe, Check } from "lucide-react";
import { useAuth } from "@/modules/auth/context";
import { useLanguage } from "@/lib/i18n/context";
import { useBranding } from "@/modules/settings/branding/context";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// ─── Schema ───────────────────────────────────────────────────────────────────

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().default(false),
});
type LoginFormValues = z.infer<typeof loginSchema>;

// ─── Error code → locale key ──────────────────────────────────────────────────
const ERROR_KEYS: Record<string, string> = {
  INVALID_CREDENTIALS: "auth.errorInvalidCredentials",
  ACCOUNT_INACTIVE:    "auth.errorInactiveAccount",
  ACCOUNT_SUSPENDED:   "auth.errorSuspendedAccount",
  TOO_MANY_ATTEMPTS:   "auth.errorTooManyAttempts",
};

// ─── Language switcher (minimal — available before login) ─────────────────────
function MiniLanguageSwitcher() {
  const { locale, setLocale, t } = useLanguage();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2.5 text-xs font-semibold">
          <Globe className="h-3.5 w-3.5" />
          {locale.toUpperCase()}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-32">
        {(["en", "ar"] as const).map((loc) => (
          <DropdownMenuItem
            key={loc}
            onClick={() => setLocale(loc)}
            className={cn("flex items-center justify-between", locale === loc && "text-primary")}
          >
            <span>{t(loc === "en" ? "lang.english" : "lang.arabic")}</span>
            {locale === loc && <Check className="h-3.5 w-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Login Form ───────────────────────────────────────────────────────────────

export function LoginForm() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const { branding } = useBranding();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/dashboard";

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  // readOnly starts true; removed after hydration so browser never autofills on load
  const [fieldsReady, setFieldsReady] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  });

  // Force-clear any browser-injected autofill values after mount
  useEffect(() => {
    form.reset({ email: "", password: "", rememberMe: false });
    setFieldsReady(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { isSubmitting } = form.formState;

  async function onSubmit(values: LoginFormValues) {
    setAuthError(null);
    try {
      await login(values.email, values.password, values.rememberMe);
      router.replace(next);
    } catch (err) {
      const code = err instanceof Error ? err.message : "INVALID_CREDENTIALS";
      const key = ERROR_KEYS[code] ?? "auth.errorInvalidCredentials";
      setAuthError(t(key));
      setShake(true);
      setTimeout(() => setShake(false), 600);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      {/* Language switcher — top right */}
      <div className="flex justify-end p-4">
        <MiniLanguageSwitcher />
      </div>

      {/* Centered card */}
      <div className="flex flex-1 items-center justify-center px-4">
        <div className="w-full max-w-sm">
          {/* Brand */}
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-lg overflow-hidden">
              {branding.logoUrl
                ? <img src={branding.logoUrl} alt={branding.shopName} className="h-full w-full object-contain" />
                : <Cookie className="h-7 w-7 text-primary-foreground" />}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {branding.shopName}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("auth.loginSubtitle")}
            </p>
          </div>

          {/* Card */}
          <div
            className={cn("rounded-xl border bg-card p-6 shadow-sm transition-transform", shake && "animate-[shake_0.5s_ease-in-out]")}>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
                noValidate
                autoComplete="off"
                data-form-type="other"
              >
                {/*
                  Honeypot pair — positioned off-screen (NOT display:none; Chrome ignores
                  display:none inputs for autofill). Chrome fills THESE instead of the real
                  inputs because they appear first and have the standard autocomplete hints.
                */}
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: "-9999px",
                    top: "-9999px",
                    width: "1px",
                    height: "1px",
                    overflow: "hidden",
                    opacity: 0,
                    pointerEvents: "none",
                  }}
                >
                  <input
                    type="text"
                    name="fakeusernameremembered"
                    tabIndex={-1}
                    autoComplete="username"
                    readOnly
                  />
                  <input
                    type="password"
                    name="fakepasswordremembered"
                    tabIndex={-1}
                    autoComplete="current-password"
                    readOnly
                  />
                </div>
                {/* Email */}
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("auth.email")}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="text"
                          inputMode="email"
                          name="lm_identifier"
                          placeholder={t("auth.emailPlaceholder")}
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          readOnly={!fieldsReady}
                          onFocus={e => e.currentTarget.removeAttribute("readonly")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Password */}
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("auth.password")}</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type={showPassword ? "text" : "password"}
                            name="lm_credential"
                            placeholder={t("auth.passwordPlaceholder")}
                            autoComplete="new-password"
                            className="pe-10"
                            readOnly={!fieldsReady}
                            onFocus={e => e.currentTarget.removeAttribute("readonly")}
                            data-lpignore="true"
                            data-1p-ignore="true"
                            data-bwignore="true"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                            tabIndex={-1}
                            aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                          >
                            {showPassword
                              ? <EyeOff className="h-4 w-4" />
                              : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Remember me */}
                <FormField
                  control={form.control}
                  name="rememberMe"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="remember-me"
                          checked={field.value}
                          onChange={field.onChange}
                          className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
                        />
                        <label
                          htmlFor="remember-me"
                          className="text-sm text-muted-foreground cursor-pointer select-none"
                        >
                          {t("auth.rememberMe")}
                        </label>
                      </div>
                    </FormItem>
                  )}
                />

                {/* Auth error banner */}
                {authError && (
                  <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2.5 text-sm text-destructive">
                    {authError}
                  </div>
                )}

                {/* Submit */}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                  {isSubmitting ? t("auth.signingIn") : t("auth.signIn")}
                </Button>
              </form>
            </Form>  
          </div>

        </div>
      </div>
    </div>
  );
}
