"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import type { StoredUser, Permissions } from "@/modules/auth/types";
import { ALL_PERMISSIONS, DEFAULT_EMPLOYEE_PERMISSIONS } from "@/modules/auth/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { PasswordStrengthMeter, isPasswordStrong } from "./password-strength";

// ─── Schema & types ───────────────────────────────────────────────────────────

const PERM_KEYS: (keyof Permissions)[] = [
  "dashboard", "sweets", "ingredients", "recipes",
  "inventory", "employees", "sales", "notes", "settings",
];

const SELECT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const formSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  password: z.string().optional(),
  confirm_password: z.string().optional(),
  role: z.enum(["manager", "employee"] as const),
  status: z.enum(["active", "inactive", "suspended"] as const),
  permissions: z.object({
    dashboard: z.boolean(), sweets: z.boolean(), ingredients: z.boolean(),
    recipes: z.boolean(), inventory: z.boolean(), employees: z.boolean(),
    sales: z.boolean(), notes: z.boolean(), settings: z.boolean(),
  }),
});
type FormValues = z.infer<typeof formSchema>;

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editTarget?: StoredUser;
  onSubmit: (values: FormValues & { isEditing: boolean }) => Promise<void>;
  submitting: boolean;
}

export function AccountFormDialog({ open, onOpenChange, editTarget, onSubmit, submitting }: Props) {
  const { t } = useLanguage();
  const isEditing = !!editTarget;
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      full_name: "", email: "", password: "", confirm_password: "",
      role: "employee", status: "active",
      permissions: DEFAULT_EMPLOYEE_PERMISSIONS,
    },
  });

  const watchRole     = form.watch("role");
  const watchPassword = form.watch("password") ?? "";

  useEffect(() => {
    if (!open) return;
    form.clearErrors();
    if (isEditing && editTarget) {
      form.reset({
        full_name: editTarget.full_name, email: editTarget.email,
        password: "", confirm_password: "",
        role: editTarget.role, status: editTarget.status,
        permissions: editTarget.permissions,
      });
    } else {
      form.reset({
        full_name: "", email: "", password: "", confirm_password: "",
        role: "employee", status: "active", permissions: DEFAULT_EMPLOYEE_PERMISSIONS,
      });
    }
  }, [open, editTarget, isEditing, form]);

  useEffect(() => {
    if (watchRole === "manager") form.setValue("permissions", ALL_PERMISSIONS);
  }, [watchRole, form]);

  async function handleSubmit(values: FormValues) {
    // Extra validation not handled by zod
    if (!isEditing) {
      if (!values.password || values.password.length < 8) {
        form.setError("password", { message: t("auth.errorPasswordWeak") }); return;
      }
      if (!isPasswordStrong(values.password)) {
        form.setError("password", { message: t("auth.errorPasswordWeak") }); return;
      }
      if (values.password !== values.confirm_password) {
        form.setError("confirm_password", { message: t("auth.errorPasswordMismatch") }); return;
      }
    } else if (values.password) {
      if (values.password.length < 8 || !isPasswordStrong(values.password)) {
        form.setError("password", { message: t("auth.errorPasswordWeak") }); return;
      }
    }
    await onSubmit({ ...values, isEditing });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t("auth.editUser") : t("auth.addUser")}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? t("auth.editUserDescription") : t("auth.addUserDescription")}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" noValidate>
            {/* Name + Email */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField control={form.control} name="full_name" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("auth.userName")}</FormLabel>
                  <FormControl><Input placeholder="e.g. Sara Ahmed" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("auth.userEmail")}</FormLabel>
                  <FormControl><Input type="email" placeholder="user@example.com" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Password */}
            <FormField control={form.control} name="password" render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t("auth.userPassword")}
                  {isEditing && (
                    <span className="ms-1 text-xs text-muted-foreground">
                      ({t("auth.userPasswordOptional")})
                    </span>
                  )}
                </FormLabel>
                <FormControl>
                  <div className="relative">
                    <KeyRound className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showPw ? "text" : "password"}
                      placeholder={isEditing ? t("auth.userPasswordOptional") : "Min 8 chars, uppercase + number"}
                      className="ps-9 pe-10"
                      {...field}
                    />
                    <button type="button" tabIndex={-1} onClick={() => setShowPw(v => !v)}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </FormControl>
                {watchPassword && <PasswordStrengthMeter password={watchPassword} className="mt-1.5" />}
                <FormMessage />
              </FormItem>
            )} />

            {/* Confirm password — only on add */}
            {!isEditing && (
              <FormField control={form.control} name="confirm_password" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("auth.userConfirmPassword")}</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <KeyRound className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showConfirm ? "text" : "password"}
                        placeholder={t("auth.userConfirmPassword")}
                        className="ps-9 pe-10"
                        {...field}
                      />
                      <button type="button" tabIndex={-1} onClick={() => setShowConfirm(v => !v)}
                        className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            )}

            {/* Role + Status */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField control={form.control} name="role" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("auth.userRole")}</FormLabel>
                  <FormControl>
                    <select {...field} className={SELECT_CLASS}>
                      <option value="manager">{t("auth.roleManager")}</option>
                      <option value="employee">{t("auth.roleEmployee")}</option>
                    </select>
                  </FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("auth.userStatus")}</FormLabel>
                  <FormControl>
                    <select {...field} className={SELECT_CLASS}>
                      <option value="active">{t("auth.statusActive")}</option>
                      <option value="inactive">{t("auth.statusInactive")}</option>
                      <option value="suspended">{t("auth.statusSuspended")}</option>
                    </select>
                  </FormControl>
                </FormItem>
              )} />
            </div>

            {/* Permissions — employee only */}
            {watchRole === "employee" && (
              <div className="rounded-lg border p-3 space-y-2.5">
                <p className="text-sm font-medium">{t("auth.userPermissions")}</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                  {PERM_KEYS.map((key) => (
                    <FormField key={key} control={form.control} name={`permissions.${key}`} render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox" id={`perm-${key}`}
                            checked={field.value as boolean} onChange={field.onChange}
                            className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
                          />
                          <label htmlFor={`perm-${key}`} className="text-sm cursor-pointer select-none capitalize">
                            {t(`auth.perm${key.charAt(0).toUpperCase() + key.slice(1)}`)}
                          </label>
                        </div>
                      </FormItem>
                    )} />
                  ))}
                </div>
              </div>
            )}

            {/* Manager = suspended note */}
            {isEditing && editTarget?.id && form.watch("status") === "suspended" && (
              <div className="flex items-start gap-2 rounded-lg border border-orange-200 bg-orange-50 dark:border-orange-900/50 dark:bg-orange-950/30 px-3 py-2.5 text-xs text-orange-700 dark:text-orange-400">
                <ShieldAlert className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>{t("auth.suspendedWarning")}</span>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {submitting
                  ? t("common.saving")
                  : isEditing ? t("common.saveChanges") : t("auth.addUser")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
