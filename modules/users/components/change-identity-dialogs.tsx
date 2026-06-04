"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AtSign, Eye, EyeOff, Loader2, Check, X, User, Mail,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { USERNAME_REGEX, DISPLAY_NAME_REGEX } from "@/modules/auth/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";

// ─── Shared password input ─────────────────────────────────────────────────────

function PasswordInput({
  show, onToggle, ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { show: boolean; onToggle: () => void }) {
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} className="pe-10" autoComplete="new-password" {...props} />
      <button type="button" tabIndex={-1} onClick={onToggle}
        className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

// ─── Username availability indicator ──────────────────────────────────────────

function UsernameStatus({ username, available, checking }: {
  username: string; available: boolean | null; checking: boolean;
}) {
  const { t } = useLanguage();
  if (!username || !USERNAME_REGEX.test(username)) return null;
  if (checking) return (
    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
      <Loader2 className="h-3 w-3 animate-spin" />
      {t("account.checkingUsername")}
    </p>
  );
  if (available === true) return (
    <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
      <Check className="h-3 w-3" />
      {t("account.usernameAvailable")}
    </p>
  );
  if (available === false) return (
    <p className="mt-1 flex items-center gap-1.5 text-xs text-destructive">
      <X className="h-3 w-3" />
      {t("account.usernameTaken")}
    </p>
  );
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Change Username Dialog
// ═══════════════════════════════════════════════════════════════════════════════

const usernameSchema = z.object({
  username: z.string().regex(USERNAME_REGEX, "account.usernameFormat"),
});
type UsernameValues = z.infer<typeof usernameSchema>;

interface ChangeUsernameProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Override target user (manager changing another user's username) */
  targetUserId?: string;
}

export function ChangeUsernameDialog({ open, onOpenChange, targetUserId }: ChangeUsernameProps) {
  const { t } = useLanguage();
  const { changeUsername, isUsernameAvailable, user } = useAuth();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const form = useForm<UsernameValues>({
    resolver: zodResolver(usernameSchema),
    defaultValues: { username: "" },
    mode: "onChange",
  });

  const watchUsername = form.watch("username");

  const checkAvailability = useCallback((value: string) => {
    if (!value || !USERNAME_REGEX.test(value)) { setAvailable(null); return; }
    setChecking(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try { setAvailable(await isUsernameAvailable(value)); } catch { setAvailable(null); }
      setChecking(false);
    }, 400);
  }, [isUsernameAvailable]);

  useEffect(() => { checkAvailability(watchUsername); }, [watchUsername, checkAvailability]);

  useEffect(() => {
    if (!open) { form.reset(); setAvailable(null); setChecking(false); }
    else if (user?.username) form.setValue("username", user.username);
  }, [open, user, form]);

  async function onSubmit(values: UsernameValues) {
    if (available === false) { form.setError("username", { message: t("account.usernameTaken") }); return; }
    try {
      await changeUsername(values.username);
      toast.success(t("account.usernameChanged"));
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "USERNAME_TAKEN") form.setError("username", { message: t("account.usernameTaken") });
      else if (msg === "INVALID_USERNAME") form.setError("username", { message: t("account.usernameFormat") });
      else toast.error(t("auth.errorGeneric"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { form.reset(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AtSign className="h-4 w-4 text-primary" />
            {t("account.changeUsernameTitle")}
          </DialogTitle>
          <DialogDescription>{t("account.changeUsernameDescription")}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField control={form.control} name="username" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("account.username")}</FormLabel>
                <FormControl>
                  <div className="relative">
                    <span className="absolute start-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground select-none">@</span>
                    <Input
                      placeholder="your_handle"
                      className={cn("ps-7", available === true && "border-emerald-500 focus-visible:ring-emerald-500/20")}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      {...field}
                    />
                  </div>
                </FormControl>
                <UsernameStatus username={field.value} available={available} checking={checking} />
                <FormMessage>{t(form.formState.errors.username?.message ?? "")}</FormMessage>
              </FormItem>
            )} />
            <p className="text-xs text-muted-foreground">{t("account.usernameRules")}</p>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { form.reset(); onOpenChange(false); }}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting || available === false || checking}>
                {form.formState.isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {t("account.saveUsername")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Change Display Name Dialog
// ═══════════════════════════════════════════════════════════════════════════════

const displayNameSchema = z.object({
  full_name: z.string().min(2).max(50).regex(DISPLAY_NAME_REGEX, "account.displayNameFormat"),
});
type DisplayNameValues = z.infer<typeof displayNameSchema>;

interface ChangeDisplayNameProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ChangeDisplayNameDialog({ open, onOpenChange }: ChangeDisplayNameProps) {
  const { t } = useLanguage();
  const { changeOwnDisplayName, user } = useAuth();

  const form = useForm<DisplayNameValues>({
    resolver: zodResolver(displayNameSchema),
    defaultValues: { full_name: "" },
  });

  useEffect(() => {
    if (open && user) form.reset({ full_name: user.full_name });
    else form.reset();
  }, [open, user, form]);

  async function onSubmit(values: DisplayNameValues) {
    try {
      await changeOwnDisplayName(values.full_name.trim());
      toast.success(t("account.displayNameChanged"));
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "INVALID_NAME") form.setError("full_name", { message: t("account.displayNameFormat") });
      else toast.error(t("auth.errorGeneric"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { form.reset(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            {t("account.changeDisplayNameTitle")}
          </DialogTitle>
          <DialogDescription>{t("account.changeDisplayNameDescription")}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField control={form.control} name="full_name" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("account.displayName")}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t("account.displayNamePlaceholder")}
                    autoComplete="off"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <p className="text-xs text-muted-foreground">{t("account.displayNameRules")}</p>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { form.reset(); onOpenChange(false); }}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {t("common.saveChanges")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Change Email Dialog
// ═══════════════════════════════════════════════════════════════════════════════

const emailSchema = z.object({
  new_email:   z.string().email(),
  password:    z.string().min(1, "Password is required"),
});
type EmailValues = z.infer<typeof emailSchema>;

interface ChangeEmailProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ChangeEmailDialog({ open, onOpenChange }: ChangeEmailProps) {
  const { t } = useLanguage();
  const { changeOwnEmail } = useAuth();
  const [showPw, setShowPw] = useState(false);

  const form = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { new_email: "", password: "" },
  });

  useEffect(() => { if (!open) form.reset(); }, [open, form]);

  async function onSubmit(values: EmailValues) {
    try {
      await changeOwnEmail(values.password, values.new_email);
      toast.success(t("account.emailChanged"));
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "CURRENT_PASSWORD_WRONG") form.setError("password", { message: t("auth.errorCurrentPasswordWrong") });
      else if (msg === "EMAIL_EXISTS") form.setError("new_email", { message: t("auth.errorEmailExists") });
      else toast.error(t("auth.errorGeneric"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { form.reset(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            {t("account.changeEmailTitle")}
          </DialogTitle>
          <DialogDescription>{t("account.changeEmailDescription")}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate autoComplete="off">
            <FormField control={form.control} name="new_email" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("account.newEmail")}</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    inputMode="email"
                    placeholder="new@example.com"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="password" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("account.confirmWithPassword")}</FormLabel>
                <FormControl>
                  <PasswordInput show={showPw} onToggle={() => setShowPw(v => !v)}
                    placeholder={t("auth.passwordPlaceholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { form.reset(); onOpenChange(false); }}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {t("account.saveEmail")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
