import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Search } from "lucide-react";

import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/utils";
import { useToast } from "@/hooks/useToast";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { MovementTypeBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { RecordMovementModal } from "@/features/stock-movements/RecordMovementModal";
import {
  MovementType,
  Product,
  ProductListResponse,
  StockMovement,
  StockMovementListResponse,
} from "@/types";

export function StockMovementsPage() {
  const { toast } = useToast();
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [modalState, setModalState] = useState<{ open: boolean; type: MovementType }>({
    open: false,
    type: "IN",
  });

  const fetchMovements = useCallback(async () => {
    setLoading(true);
    try {
      const [movRes, prodRes] = await Promise.all([
        api.get<StockMovementListResponse>("/stock-movements", {
          params: {
            search: search || undefined,
            type: typeFilter !== "ALL" ? typeFilter : undefined,
            page,
            page_size: 15,
          },
        }),
        api.get<ProductListResponse>("/products", { params: { page: 1, page_size: 100 } }),
      ]);
      setMovements(movRes.data.items);
      setTotal(movRes.data.total);
      setTotalPages(movRes.data.total_pages);
      setProducts(prodRes.data.items);
    } catch (err) {
      toast("Failed to load stock movements", {
        description: getApiErrorMessage(err),
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, page, toast]);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  return (
    <div>
      <PageHeader
        title="Stock Movements"
        description="Immutable ledger of all stock-in and stock-out transactions."
        actions={
          <>
            <Button onClick={() => setModalState({ open: true, type: "IN" })}>
              <ArrowDownLeft className="h-4 w-4" />
              Stock In
            </Button>
            <Button
              variant="secondary"
              onClick={() => setModalState({ open: true, type: "OUT" })}
            >
              <ArrowUpRight className="h-4 w-4" />
              Stock Out
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by product, user, reference number, reason, or notes..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Movement Types</option>
            <option value="IN">Stock In Only</option>
            <option value="OUT">Stock Out Only</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : movements.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No stock movements recorded"
          description="Record a stock-in or stock-out transaction to start tracking inventory flow."
          action={
            <Button onClick={() => setModalState({ open: true, type: "IN" })}>
              Record First Movement
            </Button>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900/60 text-slate-500 dark:text-zinc-400 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Qty</th>
                  <th className="px-4 py-3 font-medium">Stock Change</th>
                  <th className="px-4 py-3 font-medium">Reason / Ref</th>
                  <th className="px-4 py-3 font-medium">Performed By</th>
                  <th className="px-4 py-3 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-zinc-100">
                        {m.product_name}
                      </p>
                      <p className="text-[11px] text-slate-400">{m.product_category}</p>
                    </td>
                    <td className="px-4 py-3">
                      <MovementTypeBadge type={m.type} />
                    </td>
                    <td className="px-4 py-3 font-mono-num font-semibold">
                      {m.type === "IN" ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          +{m.quantity}
                        </span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400">
                          -{m.quantity}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-slate-600 dark:text-zinc-300">
                      {m.previous_stock} →{" "}
                      <span className="font-semibold text-slate-900 dark:text-zinc-100">
                        {m.new_stock}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-[220px]">
                      {m.reason && (
                        <p className="text-slate-700 dark:text-zinc-200 truncate">{m.reason}</p>
                      )}
                      {m.reference_number && (
                        <p className="text-[11px] font-mono-num text-slate-400 truncate">
                          Ref: {m.reference_number}
                        </p>
                      )}
                      {m.notes && !m.reason && !m.reference_number && (
                        <p className="text-slate-500 dark:text-zinc-400 truncate">{m.notes}</p>
                      )}
                      {!m.reason && !m.reference_number && !m.notes && (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800 dark:text-zinc-200">{m.performed_by_name}</p>
                      <p className="text-[11px] text-slate-400">{m.performed_by_role}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                      {formatDateTime(m.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 dark:border-zinc-800 px-4 py-3 text-xs text-slate-500 dark:text-zinc-400">
            <span>
              Showing {movements.length} of {total} movements (Page {page} of {totalPages})
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <RecordMovementModal
        open={modalState.open}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
        onSuccess={fetchMovements}
        products={products}
        defaultType={modalState.type}
      />
    </div>
  );
}
