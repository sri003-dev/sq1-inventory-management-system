import { Dialog } from "@/components/ui/Dialog";
import { StockStatusBadge } from "@/components/shared/StatusBadge";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { Product } from "@/types";

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  if (!product) return null;

  return (
    <Dialog
      open={Boolean(product)}
      onClose={onClose}
      title={product.name}
      description={`Product ID #${product.id} • ${product.category}`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/50 p-3.5">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Current Stock
            </p>
            <p className="text-2xl font-semibold font-mono-num text-slate-900 dark:text-zinc-50 mt-0.5">
              {formatNumber(product.quantity)}
            </p>
          </div>
          <StockStatusBadge status={product.stock_status} />
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
            <p className="text-slate-500 dark:text-zinc-400">Unit Price</p>
            <p className="mt-1 text-sm font-semibold font-mono-num text-slate-900 dark:text-zinc-100">
              {formatCurrency(product.unit_price)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
            <p className="text-slate-500 dark:text-zinc-400">Min. Stock Level</p>
            <p className="mt-1 text-sm font-semibold font-mono-num text-slate-900 dark:text-zinc-100">
              {formatNumber(product.minimum_stock_level)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
            <p className="text-slate-500 dark:text-zinc-400">Supplier</p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-zinc-100">
              {product.supplier_name}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
            <p className="text-slate-500 dark:text-zinc-400">Created Date</p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-zinc-100">
              {formatDate(product.created_at)}
            </p>
          </div>
        </div>

        {product.description && (
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3 text-xs">
            <p className="text-slate-500 dark:text-zinc-400 mb-1">Description</p>
            <p className="text-slate-700 dark:text-zinc-300 leading-relaxed">
              {product.description}
            </p>
          </div>
        )}
      </div>
    </Dialog>
  );
}
