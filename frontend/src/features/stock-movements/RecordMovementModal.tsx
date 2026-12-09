import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/utils";
import { useToast } from "@/hooks/useToast";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { MovementType, Product } from "@/types";

const movementSchema = z
  .object({
    product_id: z.coerce.number().int().positive("Select a product"),
    type: z.enum(["IN", "OUT"]),
    quantity: z.coerce
      .number()
      .int("Quantity must be a whole number")
      .positive("Quantity must be greater than 0")
      .max(1000000),
    reason: z.string().max(255).optional(),
    reference_number: z.string().max(100).optional(),
    notes: z.string().max(1000).optional(),
  })
  .refine((d) => d.type === "IN" || (d.reason && d.reason.trim().length > 0), {
    message: "Reason is required for Stock Out",
    path: ["reason"],
  });

type MovementFormValues = z.infer<typeof movementSchema>;

interface RecordMovementModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  products: Product[];
  defaultType?: MovementType;
  defaultProductId?: number;
}

export function RecordMovementModal({
  open,
  onClose,
  onSuccess,
  products,
  defaultType = "IN",
  defaultProductId,
}: RecordMovementModalProps) {
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      type: defaultType,
      product_id: defaultProductId || (products[0]?.id ?? 0),
      quantity: 1,
      reason: "",
      reference_number: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        type: defaultType,
        product_id: defaultProductId || (products[0]?.id ?? 0),
        quantity: 1,
        reason: "",
        reference_number: "",
        notes: "",
      });
    }
  }, [open, defaultType, defaultProductId, products, reset]);

  const movementType = watch("type");
  const selectedProductId = Number(watch("product_id"));
  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const onSubmit = async (values: MovementFormValues) => {
    try {
      await api.post("/stock-movements", {
        ...values,
        reason: values.type === "OUT" ? values.reason?.trim() : null,
        reference_number: values.reference_number?.trim() || null,
        notes: values.notes?.trim() || null,
      });
      toast(
        values.type === "IN" ? "Stock-in recorded" : "Stock-out recorded",
        {
          description: `Updated ${selectedProduct?.name ?? "product"} inventory.`,
          variant: "success",
        }
      );
      onSuccess();
      onClose();
    } catch (err) {
      toast("Transaction failed", {
        description: getApiErrorMessage(err, "Could not record stock movement."),
        variant: "error",
      });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Record Stock Movement"
      description="Atomically update product stock and log an immutable audit entry."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Movement Type Switch */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setValue("type", "IN")}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              movementType === "IN"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
            }`}
          >
            <ArrowDownLeft className="h-3.5 w-3.5" />
            Stock In
          </button>
          <button
            type="button"
            onClick={() => setValue("type", "OUT")}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              movementType === "OUT"
                ? "bg-rose-600 text-white shadow-xs"
                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
            }`}
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Stock Out
          </button>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="product_id">Product</Label>
          <Select id="product_id" {...register("product_id")}>
            <option value={0}>Select a product...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Available: {p.quantity})
              </option>
            ))}
          </Select>
          {errors.product_id && (
            <p className="text-[11px] text-rose-500">{errors.product_id.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              min={1}
              {...register("quantity")}
            />
            {selectedProduct && (
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Current stock: <span className="font-mono-num font-medium">{selectedProduct.quantity}</span>
              </p>
            )}
            {errors.quantity && (
              <p className="text-[11px] text-rose-500">{errors.quantity.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reference_number">Reference # (Optional)</Label>
            <Input
              id="reference_number"
              placeholder="e.g. PO-2026-041"
              {...register("reference_number")}
            />
          </div>
        </div>

        {movementType === "OUT" && (
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason for Stock Out</Label>
            <Input
              id="reason"
              placeholder="e.g. Customer dispatch, damaged goods, internal use"
              {...register("reason")}
            />
            {errors.reason && (
              <p className="text-[11px] text-rose-500">{errors.reason.message}</p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="notes">Notes (Optional)</Label>
          <textarea
            id="notes"
            rows={2}
            placeholder="Additional context for this movement..."
            className="flex w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            {...register("notes")}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting} disabled={products.length === 0}>
            {movementType === "IN" ? "Record Stock In" : "Record Stock Out"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
