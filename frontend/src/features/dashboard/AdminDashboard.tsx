import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import { MovementTypeBadge, StockStatusBadge } from "@/components/shared/StatusBadge";
import { AdminDashboardData } from "@/types";

const CHART_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6"];

export function AdminDashboard({ data }: { data: AdminDashboardData }) {
  return (
    <div className="space-y-6">
      {/* Top Asymmetric KPI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Hero Valuation & Units Panel */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Total Inventory Valuation
              </p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight font-mono-num text-slate-900 dark:text-zinc-50">
                {formatCurrency(data.total_inventory_value)}
              </p>
            </div>
            <div className="rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Live Valuation
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-slate-100 dark:border-zinc-800/80 pt-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
                <Package className="h-3.5 w-3.5 text-indigo-500" />
                Products
              </div>
              <p className="mt-1 text-lg font-semibold font-mono-num text-slate-900 dark:text-zinc-100">
                {formatNumber(data.total_products)}
              </p>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-zinc-400">Total Stock Units</div>
              <p className="mt-1 text-lg font-semibold font-mono-num text-slate-900 dark:text-zinc-100">
                {formatNumber(data.total_stock_quantity)}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
                <Truck className="h-3.5 w-3.5 text-indigo-500" />
                Suppliers
              </div>
              <p className="mt-1 text-lg font-semibold font-mono-num text-slate-900 dark:text-zinc-100">
                {formatNumber(data.total_suppliers)}
              </p>
            </div>
          </div>
        </div>

        {/* Stock Risk / Attention Panel */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <Link
            to="/products?stock_status=LOW_STOCK"
            className="group rounded-2xl border border-amber-500/25 bg-amber-500/5 hover:bg-amber-500/10 transition-colors p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  Low Stock Alerts
                </p>
                <p className="text-xl font-bold font-mono-num text-slate-900 dark:text-zinc-50">
                  {formatNumber(data.low_stock_products)}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-amber-500 opacity-70 group-hover:translate-x-0.5 transition-transform" />
          </Link>

          <Link
            to="/products?stock_status=OUT_OF_STOCK"
            className="group rounded-2xl border border-rose-500/25 bg-rose-500/5 hover:bg-rose-500/10 transition-colors p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <XCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
                  Out of Stock Items
                </p>
                <p className="text-xl font-bold font-mono-num text-slate-900 dark:text-zinc-50">
                  {formatNumber(data.out_of_stock_products)}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-rose-500 opacity-70 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Monthly Stock In vs Stock Out */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Monthly Stock Flow
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Stock-in vs stock-out units over the last 6 months
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-zinc-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> In
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> Out
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_movements} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.18)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181b",
                    borderColor: "#27272a",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#f4f4f5",
                  }}
                  itemStyle={{ color: "#f4f4f5" }}
                  labelStyle={{ color: "#a1a1aa" }}
                />
                <Bar dataKey="stock_in" name="Stock In" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="stock_out" name="Stock Out" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Stock by Category
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Distribution of units across product categories
            </p>
          </div>

          {data.category_distribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
              Add products to see category distribution.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.category_distribution}
                      dataKey="total_quantity"
                      nameKey="category"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {data.category_distribution.map((entry, idx) => (
                        <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#18181b",
                        borderColor: "#27272a",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#f4f4f5",
                      }}
                      itemStyle={{ color: "#f4f4f5" }}
                      labelStyle={{ color: "#a1a1aa" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {data.category_distribution.map((item, idx) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between text-xs py-1"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="truncate text-slate-700 dark:text-zinc-300">
                        {item.category}
                      </span>
                    </div>
                    <span className="font-mono-num font-medium text-slate-900 dark:text-zinc-100 ml-2">
                      {formatNumber(item.total_quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Stock Movements */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Recent Stock Movements
            </h2>
            <Link
              to="/stock-movements"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900/60 text-slate-500 dark:text-zinc-400 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Product</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">Qty</th>
                  <th className="px-4 py-2.5 font-medium">By</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                {data.recent_movements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No stock movements recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.recent_movements.map((m) => (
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
                      <td className="px-4 py-2.5 text-slate-500 dark:text-zinc-400">
                        {m.performed_by_name}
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

        {/* Low Stock Alert Items */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Restock Priority
            </h2>
            <Link
              to="/products"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Manage catalog
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800/70">
            {data.low_stock_alerts.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-400">
                All products are well-stocked above minimum thresholds.
              </div>
            ) : (
              data.low_stock_alerts.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-5 py-3 hover:bg-slate-50/70 dark:hover:bg-zinc-900/40"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-medium text-slate-900 dark:text-zinc-100 truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      Min: {item.minimum_stock_level} • {item.supplier_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-mono-num font-semibold text-slate-900 dark:text-zinc-100">
                      {item.quantity} left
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
