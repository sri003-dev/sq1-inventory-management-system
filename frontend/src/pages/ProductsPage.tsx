import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowUpDown,
  Eye,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { api } from "@/lib/api";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StockStatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProductFormModal } from "@/features/products/ProductFormModal";
import { ProductDetailModal } from "@/features/products/ProductDetailModal";
import { Product, ProductListResponse, Supplier } from "@/types";

export function ProductsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.role === "ADMIN";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get("stock_status");
  const validInitialStatus =
    initialStatus === "IN_STOCK" ||
    initialStatus === "LOW_STOCK" ||
    initialStatus === "OUT_OF_STOCK"
      ? initialStatus
      : "ALL";

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState(validInitialStatus);
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(true);

  const [formModal, setFormModal] = useState<{ open: boolean; product: Product | null }>({
    open: false,
    product: null,
  });
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<ProductListResponse>("/products", {
        params: {
          search: search || undefined,
          category: category !== "ALL" ? category : undefined,
          stock_status: statusFilter !== "ALL" ? statusFilter : undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
          page,
          page_size: 10,
        },
      });
      setProducts(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setCategories(data.categories);
    } catch (err) {
      toast("Failed to load products", {
        description: getApiErrorMessage(err),
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [search, category, statusFilter, sortBy, sortOrder, page, toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (isAdmin) {
      api
        .get<{ items: Supplier[] }>("/suppliers")
        .then((res) => setSuppliers(res.data.items))
        .catch(() => {});
    }
  }, [isAdmin]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      toast("Product deleted", { variant: "success" });
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) {
      toast("Delete failed", { description: getApiErrorMessage(err), variant: "error" });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Products"
        description={
          isAdmin
            ? "Manage catalog items, stock thresholds, and supplier assignments."
            : "Browse product inventory and live stock availability."
        }
        actions={
          isAdmin && (
            <Button onClick={() => setFormModal({ open: true, product: null })}>
              <Plus className="h-4 w-4" />
              Add Product
            </Button>
          )
        }
      />

      {/* Filter & Search Bar */}
      <div className="mb-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search products by name, description, or category..."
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
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:col-span-3">
          <Select
            value={statusFilter}
            onChange={(e) => {
              const nextStatus = e.target.value;
              setStatusFilter(nextStatus);
              setPage(1);
              if (nextStatus === "ALL") {
                searchParams.delete("stock_status");
              } else {
                searchParams.set("stock_status", nextStatus);
              }
              setSearchParams(searchParams, { replace: true });
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="IN_STOCK">In Stock</option>
            <option value="LOW_STOCK">Low Stock</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
          </Select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        (() => {
          const hasActiveFilters = Boolean(
            search || category !== "ALL" || statusFilter !== "ALL"
          );
          return (
            <EmptyState
              icon={Package}
              title={hasActiveFilters ? "No matching products" : "No products found"}
              description={
                hasActiveFilters
                  ? "No products match your current search or filter criteria."
                  : "No products have been added to the catalog yet."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch("");
                      setCategory("ALL");
                      setStatusFilter("ALL");
                      setPage(1);
                      searchParams.delete("stock_status");
                      setSearchParams(searchParams, { replace: true });
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : (
                  isAdmin && (
                    <Button onClick={() => setFormModal({ open: true, product: null })}>
                      <Plus className="h-4 w-4" />
                      Add First Product
                    </Button>
                  )
                )
              }
            />
          );
        })()
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900/60 text-slate-500 dark:text-zinc-400 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      Product <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort("category")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      Category <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort("quantity")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      Stock <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort("unit_price")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      Unit Price <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">Supplier</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                {products.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-zinc-100">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono-num">
                        ID #{product.id}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-zinc-300">
                      {product.category}
                    </td>
                    <td className="px-4 py-3 font-mono-num font-medium text-slate-900 dark:text-zinc-100">
                      {formatNumber(product.quantity)}
                      <span className="text-[11px] font-normal text-slate-400 ml-1">
                        (min {product.minimum_stock_level})
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-slate-700 dark:text-zinc-200">
                      {formatCurrency(product.unit_price)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-zinc-300">
                      {product.supplier_name}
                    </td>
                    <td className="px-4 py-3">
                      <StockStatusBadge status={product.stock_status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                      {formatDate(product.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDetailProduct(product)}
                          title="View details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {isAdmin && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setFormModal({ open: true, product })}
                              title="Edit product"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(product)}
                              title="Delete product"
                              className="text-rose-500 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-200 dark:border-zinc-800 px-4 py-3 text-xs text-slate-500 dark:text-zinc-400">
            <span>
              Showing {products.length} of {total} products (Page {page} of {totalPages})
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

      <ProductFormModal
        open={formModal.open}
        onClose={() => setFormModal({ open: false, product: null })}
        onSuccess={fetchProducts}
        product={formModal.product}
        suppliers={suppliers}
      />

      <ProductDetailModal
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This also removes its historical stock movements.`}
        confirmLabel="Delete Product"
        isLoading={deleting}
      />
    </div>
  );
}
