import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, AlertTriangle, Package, Activity } from "lucide-react";

import { formatDateTime, formatNumber } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { MovementTypeBadge, StockStatusBadge } from "@/components/shared/StatusBadge";
import { MovementType, StaffDashboardData } from "@/types";

interface StaffDashboardProps {
  data: StaffDashboardData;
  onQuickMovement: (type: MovementType) => void;
}

export function StaffDashboard({ data, onQuickMovement }: StaffDashboardProps) {
  return (
    <div className="space-y-6">
      {/* Staff KPI & Quick Actions Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-4">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <Package className="h-3.5 w-3.5 text-emerald-500" />
              Available
            </div>
            <p className="mt-2 text-2xl font-bold font-mono-num text-slate-900 dark:text-zinc-50">
              {formatNumber(data.available_products)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-4">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              Low Stock
            </div>
            <p className="mt-2 text-2xl font-bold font-mono-num text-amber-600 dark:text-amber-400">
              {formatNumber(data.low_stock_products)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-4">
            <div className="text-xs text-slate-500 dark:text-zinc-400">Out of Stock</div>
            <p className="mt-2 text-2xl font-bold font-mono-num text-rose-600 dark:text-rose-400">
              {formatNumber(data.out_of_stock_products)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-4">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <Activity className="h-3.5 w-3.5 text-indigo-500" />
              My Actions
            </div>
            <p className="mt-2 text-2xl font-bold font-mono-num text-slate-900 dark:text-zinc-50">
              {formatNumber(data.my_movements_count)}
            </p>
          </div>
        </div>

        {/* Quick Stock In / Out Actions */}
        <div className="lg:col-span-5 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Quick Stock Actions
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Record incoming deliveries or outgoing dispatches immediately.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              type="button"
              onClick={() => onQuickMovement("IN")}
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <ArrowDownLeft className="h-4 w-4" />
              Record Stock In
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => onQuickMovement("OUT")}
              className="flex-1"
            >
              <ArrowUpRight className="h-4 w-4" />
              Record Stock Out
            </Button>
          </div>
        </div>
      </div>

      {/* Staff Recent Activity & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Your Recent Stock Activity
            </h2>
            <Link
              to="/stock-movements"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Full history
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900/60 text-slate-500 dark:text-zinc-400 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Product</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">Change</th>
                  <th className="px-4 py-2.5 font-medium">New Stock</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                {data.recent_activity.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      You haven&apos;t recorded any stock movements yet.
                    </td>
                  </tr>
                ) : (
                  data.recent_activity.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40">
                      <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-zinc-100">
                        {m.product_name}
                      </td>
                      <td className="px-4 py-2.5">
                        <MovementTypeBadge type={m.type} />
                      </td>
                      <td className="px-4 py-2.5 font-mono-num">
                        {m.type === "IN" ? `+${m.quantity}` : `-${m.quantity}`}
                      </td>
                      <td className="px-4 py-2.5 font-mono-num text-slate-700 dark:text-zinc-300">
                        {m.new_stock}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                        {formatDateTime(m.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Low-Stock Watchlist
            </h2>
            <Link
              to="/products"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View products
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800/70">
            {data.low_stock_alerts.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-400">
                No low-stock items right now.
              </div>
            ) : (
              data.low_stock_alerts.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-medium text-slate-900 dark:text-zinc-100 truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      Min: {item.minimum_stock_level}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-mono-num font-semibold">
                      {item.quantity}
                    </span>
                    <StockStatusBadge status={item.stock_status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
