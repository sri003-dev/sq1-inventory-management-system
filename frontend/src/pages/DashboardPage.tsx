import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, RefreshCw } from "lucide-react";

import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { AdminDashboard } from "@/features/dashboard/AdminDashboard";
import { StaffDashboard } from "@/features/dashboard/StaffDashboard";
import { RecordMovementModal } from "@/features/stock-movements/RecordMovementModal";
import { DashboardData, MovementType, Product, ProductListResponse } from "@/types";

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [movementModal, setMovementModal] = useState<{ open: boolean; type: MovementType }>({
    open: false,
    type: "IN",
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, prodRes] = await Promise.all([
        api.get<DashboardData>("/dashboard"),
        api.get<ProductListResponse>("/products", { params: { page: 1, page_size: 100 } }),
      ]);
      setData(dashRes.data);
      setProducts(prodRes.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load dashboard data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name.split(" ")[0] ?? "User"}`}
        description={
          user?.role === "ADMIN"
            ? "Real-time inventory valuation, stock health, and movement analytics."
            : "Live stock availability, low-stock alerts, and quick inventory actions."
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={loadDashboard} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => setMovementModal({ open: true, type: "IN" })}
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              Stock In
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setMovementModal({ open: true, type: "OUT" })}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              Stock Out
            </Button>
          </>
        }
      />

      {loading && !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Skeleton className="lg:col-span-7 h-44 rounded-2xl" />
            <Skeleton className="lg:col-span-5 h-44 rounded-2xl" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Skeleton className="lg:col-span-7 h-72 rounded-2xl" />
            <Skeleton className="lg:col-span-5 h-72 rounded-2xl" />
          </div>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </div>
      ) : data?.role === "ADMIN" ? (
        <AdminDashboard data={data} />
      ) : data?.role === "STAFF" ? (
        <StaffDashboard
          data={data}
          onQuickMovement={(type) => setMovementModal({ open: true, type })}
        />
      ) : null}

      <RecordMovementModal
        open={movementModal.open}
        onClose={() => setMovementModal((prev) => ({ ...prev, open: false }))}
        onSuccess={loadDashboard}
        products={products}
        defaultType={movementModal.type}
      />
    </div>
  );
}
