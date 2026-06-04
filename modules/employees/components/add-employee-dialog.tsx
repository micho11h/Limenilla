"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import type { Employee, CreateEmployeeInput } from "../types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters"),
  job_title: z.string().min(1, "Job title is required"),
  email: z
    .union([z.string().email("Invalid email address"), z.literal("")])
    .optional(),
  phone: z
    .string()
    .refine((v) => !v || /^[+]?[\d\s\-(). ]{7,20}$/.test(v), {
      message: "Invalid phone format",
    })
    .optional(),
  salary: z
    .union([
      z.coerce.number({ invalid_type_error: "Must be a number" }).positive("Must be positive"),
      z.literal(""),
    ])
    .optional(),
  hire_date: z.string().optional(),
  address: z.string().optional(),
  profile_image: z
    .union([z.string().url("Must be a valid URL"), z.literal("")])
    .optional(),
  status: z.enum(["active", "inactive"]),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface AddEmployeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreateEmployeeInput) => Promise<void>;
  editItem?: Employee;
  submitting?: boolean;
}

export function AddEmployeeDialog({
  open,
  onOpenChange,
  onSubmit: onSubmitProp,
  editItem,
  submitting = false,
}: AddEmployeeDialogProps) {
  const { t } = useLanguage();
  const isEditing = !!editItem;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: "",
      job_title: "",
      email: "",
      phone: "",
      salary: "",
      hire_date: "",
      address: "",
      profile_image: "",
      status: "active",
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      isEditing
        ? {
            full_name: editItem.full_name,
            job_title: editItem.job_title,
            email: editItem.email ?? "",
            phone: editItem.phone ?? "",
            salary: editItem.salary ?? "",
            hire_date: editItem.hire_date ?? "",
            address: editItem.address ?? "",
            profile_image: editItem.profile_image ?? "",
            status: editItem.status,
            notes: editItem.notes ?? "",
          }
        : {
            full_name: "",
            job_title: "",
            email: "",
            phone: "",
            salary: "",
            hire_date: "",
            address: "",
            profile_image: "",
            status: "active",
            notes: "",
          }
    );
  }, [open, editItem, isEditing, form]);

  async function handleSubmit(values: FormValues) {
    const salary =
      values.salary !== "" && values.salary !== undefined
        ? Number(values.salary)
        : null;
    await onSubmitProp({
      full_name: values.full_name,
      job_title: values.job_title,
      email: values.email || null,
      phone: values.phone || null,
      salary,
      hire_date: values.hire_date || null,
      address: values.address || null,
      profile_image: values.profile_image || null,
      status: values.status,
      notes: values.notes || null,
    });
  }

  function handleOpenChange(next: boolean) {
    if (!next) form.reset();
    onOpenChange(next);
  }

  const selectClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t("employees.dialogEditTitle") : t("employees.dialogAddTitle")}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? t("employees.dialogEditDescription")
              : t("employees.dialogAddDescription")}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
            noValidate
          >
            {/* Full Name + Job Title */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="full_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("employees.fieldFullName")} *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t("employees.fieldFullNamePlaceholder")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="job_title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("employees.fieldJobTitle")} *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t("employees.fieldJobTitlePlaceholder")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Email + Phone */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("employees.fieldEmail")}</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder={t("employees.fieldEmailPlaceholder")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("employees.fieldPhone")}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t("employees.fieldPhonePlaceholder")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Salary + Hire Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="salary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("employees.fieldSalary")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder={t("employees.fieldSalaryPlaceholder")}
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="hire_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("employees.fieldHireDate")}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Status */}
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("employees.fieldStatus")}</FormLabel>
                  <FormControl>
                    <select {...field} className={selectClass}>
                      <option value="active">{t("employees.fieldStatusActive")}</option>
                      <option value="inactive">{t("employees.fieldStatusInactive")}</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Address */}
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("employees.fieldAddress")}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t("employees.fieldAddressPlaceholder")}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Profile Image URL */}
            <FormField
              control={form.control}
              name="profile_image"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("employees.fieldProfileImage")}</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder={t("employees.fieldProfileImagePlaceholder")}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("employees.fieldNotes")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("employees.fieldNotesPlaceholder")}
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={submitting}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                {submitting
                  ? t("common.saving")
                  : isEditing
                  ? t("common.saveChanges")
                  : t("employees.addButton")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
