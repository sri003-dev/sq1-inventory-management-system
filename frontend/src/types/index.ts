export type UserRole = "ADMIN" | "STAFF";

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export type MovementType = "IN" | "OUT";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  product_count: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  category: string;
  quantity: number;
  unit_price: string | number;
  minimum_stock_level: number;
  supplier_id: number;
  supplier_name: string;
  stock_status: StockStatus;
  created_at: string;
  updated_at: string;
}

export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  categories: string[];
}

export interface StockMovement {
  id: number;
  product_id: number;
  product_name: string;
  product_category: string;
  type: MovementType;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  performed_by: number;
  performed_by_name: string;
  performed_by_role: UserRole;
  reason: string | null;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
}

export interface StockMovementListResponse {
  items: StockMovement[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CategoryDistributionItem {
  category: string;
  product_count: number;
  total_quantity: number;
  total_value: string | number;
}

export interface MonthlyMovementItem {
  month: string;
  stock_in: number;
  stock_out: number;
}

export interface AdminDashboardData {
  role: "ADMIN";
  total_products: number;
  total_stock_quantity: number;
  total_inventory_value: string | number;
  low_stock_products: number;
  out_of_stock_products: number;
  total_suppliers: number;
  recent_movements: StockMovement[];
  low_stock_alerts: Product[];
  category_distribution: CategoryDistributionItem[];
  monthly_movements: MonthlyMovementItem[];
}

export interface StaffDashboardData {
  role: "STAFF";
  available_products: number;
  low_stock_products: number;
  out_of_stock_products: number;
  my_movements_count: number;
  recent_activity: StockMovement[];
  low_stock_alerts: Product[];
}

export type DashboardData = AdminDashboardData | StaffDashboardData;
