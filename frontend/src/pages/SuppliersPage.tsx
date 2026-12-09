import { useCallback, useEffect, useState } from "react";
import { Eye, Mail, Pencil, Phone, Plus, Search, Trash2, Truck } from "lucide-react";

import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { SupplierFormModal } from "@/features/suppliers/SupplierFormModal";
import { SupplierDetailModal } from "@/features/suppliers/SupplierDetailModal";
import { Supplier } from "@/types";

export function SuppliersPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.role === "ADMIN";

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [formModal, setFormModal] = useState<{ open: boolean; supplier: Supplier | null }>({
    open: false,
    supplier: null,
  });
  const [detailSupplier, setDetailSupplier] = useState<Supplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<{ items: Supplier[]; total: number }>("/suppliers", {
        params: { search: search || undefined },
      });
      setSuppliers(data.items);
    } catch (err) {
      toast("Failed to load suppliers", {
        description: getApiErrorMessage(err),
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/suppliers/${deleteTarget.id}`);
      toast("Supplier deleted", { variant: "success" });
      setDeleteTarget(null);
      fetchSuppliers();
    } catch (err) {
      toast("Cannot delete supplier", {
        description: getApiErrorMessage(err),
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Suppliers"
        description={
          isAdmin
            ? "Manage vendor directory. Suppliers with active products cannot be deleted."
            : "View registered suppliers and contact details."
        }
        actions={
          isAdmin && (
            <Button onClick={() => setFormModal({ open: true, supplier: null })}>
              <Plus className="h-4 w-4" />
              Add Supplier
            </Button>
          )
        }
      />

      <div className="mb-4 max-w-md relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search suppliers by name, contact, email, or phone..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : suppliers.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No suppliers found"
          description={
            search
              ? "No suppliers match your search query."
              : "Add your first supplier before creating products."
          }
          action={
            isAdmin && (
              <Button onClick={() => setFormModal({ open: true, supplier: null })}>
                <Plus className="h-4 w-4" />
                Add Supplier
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.map((sup) => (
            <div
              key={sup.id}
              className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-zinc-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {sup.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                      {sup.contact_person}
                    </p>
                  </div>
                  <Badge variant="indigo">{sup.product_count} items</Badge>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-zinc-400">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{sup.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="font-mono-num">{sup.phone}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDetailSupplier(sup)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </Button>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setFormModal({ open: true, supplier: sup })}
                      title="Edit supplier"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(sup)}
                      title="Delete supplier"
                      className="text-rose-500 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <SupplierFormModal
        open={formModal.open}
        onClose={() => setFormModal({ open: false, supplier: null })}
        onSuccess={fetchSuppliers}
        supplier={formModal.supplier}
      />

      <SupplierDetailModal
        supplier={detailSupplier}
        onClose={() => setDetailSupplier(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Supplier"
        description={`Delete "${deleteTarget?.name}"? This is only allowed if no products are associated with this supplier.`}
        confirmLabel="Delete Supplier"
        isLoading={deleting}
      />
    </div>
  );
}
