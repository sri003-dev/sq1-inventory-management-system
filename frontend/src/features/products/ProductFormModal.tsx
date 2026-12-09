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
import { Select } from "@/components/ui/Select";
import { Product, Supplier } from "@/types";

const productSchema = z.object({
  name: z.string().min(2, "Product name is required").max(180),
  description: z.string().max(2000).optional(),
  category: z.string().min(2, "Category is required").max(100),
  quantity: z.coerce.number().int().min(0, "Quantity cannot be negative"),
  unit_price: z.coerce.number().min(0, "Price cannot be negative"),
  minimum_stock_level: z.coerce.number().int().min(0, "Minimum stock cannot be negative"),
  supplier_id: z.coerce.number().int().positive("Please select a supplier"),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  product?: Product | null;
  suppliers: Supplier[];
}

export function ProductFormModal({
  open,
  onClose,
  onSuccess,
  product,
  suppliers,
}: ProductFormModalProps) {
  const { toast } = useToast();
  const isEdit = Boolean(product);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
  });

  useEffect(() => {
    if (open) {
      if (product) {
        reset({
          name: product.name,
          description: product.description ?? "",
          category: product.category,
          quantity: product.quantity,
          unit_price: Number(product.unit_price),
          minimum_stock_level: product.minimum_stock_level,
          supplier_id: product.supplier_id,
        });
      } else {
        reset({
          name: "",
          description: "",
          category: "",
          quantity: 0,
          unit_price: 0,
          minimum_stock_level: 5,
          supplier_id: suppliers[0]?.id ?? 0,
        });
      }
    }
  }, [open, product, suppliers, reset]);

  const onSubmit = async (values: ProductFormValues) => {
    try {
      if (isEdit && product) {
        await api.put(`/products/${product.id}`, {
          name: values.name,
          description: values.description || null,
          category: values.category,
          unit_price: values.unit_price,
          minimum_stock_level: values.minimum_stock_level,
          supplier_id: values.supplier_id,
        });
        toast("Product updated", { variant: "success" });
      } else {
        await api.post("/products", {
          ...values,
          description: values.description || null,
        });
        toast("Product created", { variant: "success" });
      }
      onSuccess();
      onClose();
    } catch (err) {
      toast("Save failed", {
        description: getApiErrorMessage(err, "Could not save product."),
        variant: "error",
      });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Product" : "Add New Product"}
      description={
        isEdit
          ? "Update product metadata. Adjust stock levels via Stock Movements."
          : "Create a new catalog item and assign its supplier."
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="prod-name">Product name</Label>
          <Input id="prod-name" placeholder="e.g. Dell UltraSharp 27 Monitor" {...register("name")} />
          {errors.name && <p className="text-[11px] text-rose-500">{errors.name.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="prod-category">Category</Label>
            <Input
              id="prod-category"
              list="product-category-suggestions"
              placeholder="e.g. Electronics"
              {...register("category")}
            />
            <datalist id="product-category-suggestions">
              <option value="Electronics" />
              <option value="Peripherals" />
              <option value="Furniture" />
              <option value="Networking" />
              <option value="Power & Backup" />
              <option value="Office Supplies" />
            </datalist>
            {errors.category && (
              <p className="text-[11px] text-rose-500">{errors.category.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-supplier">Supplier</Label>
            <Select id="prod-supplier" {...register("supplier_id")}>
              <option value={0}>Select supplier...</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            {errors.supplier_id && (
              <p className="text-[11px] text-rose-500">{errors.supplier_id.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="prod-price">Unit price (₹)</Label>
            <Input
              id="prod-price"
              type="number"
              step="0.01"
              min={0}
              {...register("unit_price")}
            />
            {errors.unit_price && (
              <p className="text-[11px] text-rose-500">{errors.unit_price.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-qty">Initial quantity</Label>
            <Input
              id="prod-qty"
              type="number"
              min={0}
              disabled={isEdit}
              {...register("quantity")}
            />
            {errors.quantity && (
              <p className="text-[11px] text-rose-500">{errors.quantity.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-min">Min. stock alert</Label>
            <Input
              id="prod-min"
              type="number"
              min={0}
              {...register("minimum_stock_level")}
            />
            {errors.minimum_stock_level && (
              <p className="text-[11px] text-rose-500">{errors.minimum_stock_level.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="prod-desc">Description (Optional)</Label>
          <textarea
            id="prod-desc"
            rows={3}
            placeholder="SKU details, specifications, or storage notes..."
            className="flex w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            {...register("description")}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEdit ? "Save Changes" : "Create Product"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
