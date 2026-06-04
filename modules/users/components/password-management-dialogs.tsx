"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, KeyRound, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { authService } from "@/modules/auth/services";
import type { AuthUser } from "@/modules/auth/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { PasswordStrengthMeter, isPasswordStrong } from "./password-strength";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function PasswordInput({
  show, onToggle, ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { show: boolean; onToggle: () => void }) {
  return (
    <div className="relative">
      <KeyRound className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input type={show ? "text" : "password"} className="ps-9 pe-10" {...props} />
      <button type="button" tabIndex={-1} onClick={onToggle}
        className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Reset Password Dialog  — manager resets any account's password
// ═══════════════════════════════════════════════════════════════════════════════

const resetSchema = z.object({
  new_password:     z.string().min(1),
  confirm_password: z.string().min(1),
});
type ResetValues = z.infer<typeof resetSchema>;

interface ResetProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  target: AuthUser | null;
  onSuccess: () => void;
}

export function ResetPasswordDialog({ open, onOpenChange, target, onSuccess }: ResetProps) {
  const { t } = useLanguage();
  const [show1, setShow1] = useState(false);
  const [show2, setShow2] = useState(false);

  const form = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { new_password: "", confirm_password: "" },
  });

  const watchPw = form.watch("new_password");

  async function onSubmit(values: ResetValues) {
    if (!target) return;
    if (!isPasswordStrong(values.new_password)) {
      form.setError("new_password", { message: t("auth.errorPasswordWeak") }); return;
    }
    if (values.new_password !== values.confirm_password) {
      form.setError("confirm_password", { message: t("auth.errorPasswordMismatch") }); return;
    }
    try {
      await authService.resetPassword(target.id, values.new_password);
      toast.success(t("auth.passwordReset"));
      form.reset();
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "PASSWORD_HISTORY_CONFLICT") toast.error(t("auth.errorPasswordHistory"));
      else toast.error(msg || t("auth.errorGeneric"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { form.reset(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("auth.resetPasswordTitle")}</DialogTitle>
          <DialogDescription>
            {t("auth.resetPasswordDescription").replace("{{name}}", target?.full_name ?? "")}
          </DialogDescription>
        </DialogHeader>

        {/* Warning banner */}
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/30 px-3 py-2.5 text-xs text-amber-700 dark:text-amber-400">
          <TriangleAlert className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>{t("auth.resetPasswordWarning")}</span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField control={form.control} name="new_password" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("auth.newPassword")}</FormLabel>
                <FormControl>
                  <PasswordInput show={show1} onToggle={() => setShow1(v => !v)}
                    placeholder="Min 8 chars, uppercase + number" {...field} />
                </FormControl>
                {watchPw && <PasswordStrengthMeter password={watchPw} className="mt-1.5" />}
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="confirm_password" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("auth.confirmNewPassword")}</FormLabel>
                <FormControl>
                  <PasswordInput show={show2} onToggle={() => setShow2(v => !v)}
                    placeholder={t("auth.confirmNewPassword")} {...field} />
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
                {t("auth.resetPassword")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Change Own Password Dialog — any user changes their own password
// ═══════════════════════════════════════════════════════════════════════════════

const changeSchema = z.object({
  current_password: z.string().min(1),
  new_password:     z.string().min(1),
  confirm_password: z.string().min(1),
});
type ChangeValues = z.infer<typeof changeSchema>;

interface ChangeProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ChangeOwnPasswordDialog({ open, onOpenChange }: ChangeProps) {
  const { t } = useLanguage();
  const { changeOwnPassword } = useAuth();
  const [show0, setShow0] = useState(false);
  const [show1, setShow1] = useState(false);
  const [show2, setShow2] = useState(false);

  const form = useForm<ChangeValues>({
    resolver: zodResolver(changeSchema),
    defaultValues: { current_password: "", new_password: "", confirm_password: "" },
  });

  const watchPw = form.watch("new_password");

  async function onSubmit(values: ChangeValues) {
    if (!isPasswordStrong(values.new_password)) {
      form.setError("new_password", { message: t("auth.errorPasswordWeak") }); return;
    }
    if (values.new_password !== values.confirm_password) {
      form.setError("confirm_password", { message: t("auth.errorPasswordMismatch") }); return;
    }
    try {
      await changeOwnPassword(values.current_password, values.new_password);
      toast.success(t("auth.passwordChanged"));
      form.reset();
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "CURRENT_PASSWORD_WRONG")    form.setError("current_password", { message: t("auth.errorCurrentPasswordWrong") });
      else if (msg === "PASSWORD_HISTORY_CONFLICT") toast.error(t("auth.errorPasswordHistory"));
      else toast.error(msg || t("auth.errorGeneric"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { form.reset(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("auth.changePasswordTitle")}</DialogTitle>
          <DialogDescription>{t("auth.changePasswordDescription")}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField control={form.control} name="current_password" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("auth.currentPassword")}</FormLabel>
                <FormControl>
                  <PasswordInput show={show0} onToggle={() => setShow0(v => !v)}
                    placeholder={t("auth.currentPassword")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="new_password" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("auth.newPassword")}</FormLabel>
                <FormControl>
                  <PasswordInput show={show1} onToggle={() => setShow1(v => !v)}
                    placeholder="Min 8 chars, uppercase + number" {...field} />
                </FormControl>
                {watchPw && <PasswordStrengthMeter password={watchPw} className="mt-1.5" />}
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="confirm_password" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("auth.confirmNewPassword")}</FormLabel>
                <FormControl>
                  <PasswordInput show={show2} onToggle={() => setShow2(v => !v)}
                    placeholder={t("auth.confirmNewPassword")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <p className="text-xs text-muted-foreground">{t("auth.passwordHistoryHint")}</p>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { form.reset(); onOpenChange(false); }}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {t("auth.changePassword")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
