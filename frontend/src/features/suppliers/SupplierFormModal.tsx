import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/utils";
import { useToast } from "@/hooks/useToast";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Supplier } from "@/types";

const supplierSchema = z.object({
  name: z.string().min(2, "Supplier name is required").max(150),
  contact_person: z.string().min(2, "Contact person is required").max(120),
  email: z.string().email("Enter a valid email"),
  phone: z.string().min(5, "Phone number is required").max(40),
  address: z.string().min(3, "Address is required").max(500),
});

type SupplierFormValues = z.infer<typeof supplierSchema>;

interface SupplierFormModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  supplier?: Supplier | null;
}

export function SupplierFormModal({
  open,
  onClose,
  onSuccess,
  supplier,
}: SupplierFormModalProps) {
  const { toast } = useToast();
  const isEdit = Boolean(supplier);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
  });

  useEffect(() => {
    if (open) {
      if (supplier) {
        reset({
          name: supplier.name,
          contact_person: supplier.contact_person,
          email: supplier.email,
          phone: supplier.phone,
          address: supplier.address,
        });
      } else {
        reset({ name: "", contact_person: "", email: "", phone: "", address: "" });
      }
    }
  }, [open, supplier, reset]);

  const onSubmit = async (values: SupplierFormValues) => {
    try {
      if (isEdit && supplier) {
        await api.put(`/suppliers/${supplier.id}`, values);
        toast("Supplier updated", { variant: "success" });
      } else {
        await api.post("/suppliers", values);
        toast("Supplier created", { variant: "success" });
      }
      onSuccess();
      onClose();
    } catch (err) {
      toast("Save failed", {
        description: getApiErrorMessage(err, "Could not save supplier."),
        variant: "error",
      });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Supplier" : "Add Supplier"}
      description="Manage vendor contact and fulfillment details."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="sup-name">Supplier name</Label>
          <Input id="sup-name" placeholder="e.g. Apex Tech Distributors" {...register("name")} />
          {errors.name && <p className="text-[11px] text-rose-500">{errors.name.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sup-contact">Contact person</Label>
            <Input id="sup-contact" placeholder="e.g. Priya Nair" {...register("contact_person")} />
            {errors.contact_person && (
              <p className="text-[11px] text-rose-500">{errors.contact_person.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sup-phone">Phone</Label>
            <Input id="sup-phone" placeholder="+91 98765 43210" {...register("phone")} />
            {errors.phone && <p className="text-[11px] text-rose-500">{errors.phone.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sup-email">Email address</Label>
          <Input id="sup-email" type="email" placeholder="orders@apextech.in" {...register("email")} />
          {errors.email && <p className="text-[11px] text-rose-500">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sup-address">Address</Label>
          <textarea
            id="sup-address"
            rows={2}
            placeholder="Street, city, state, postal code"
            className="flex w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            {...register("address")}
          />
          {errors.address && <p className="text-[11px] text-rose-500">{errors.address.message}</p>}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEdit ? "Save Changes" : "Add Supplier"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
