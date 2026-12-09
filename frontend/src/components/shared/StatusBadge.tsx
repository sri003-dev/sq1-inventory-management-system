import { Badge } from "@/components/ui/Badge";
import { MovementType, StockStatus, UserRole } from "@/types";

export function StockStatusBadge({ status }: { status: StockStatus }) {
  if (status === "IN_STOCK") {
    return <Badge variant="success">IN STOCK</Badge>;
  }
  if (status === "LOW_STOCK") {
    return <Badge variant="warning">LOW STOCK</Badge>;
  }
  return <Badge variant="danger">OUT OF STOCK</Badge>;
}

export function MovementTypeBadge({ type }: { type: MovementType }) {
  return type === "IN" ? (
    <Badge variant="success">STOCK IN</Badge>
  ) : (
    <Badge variant="danger">STOCK OUT</Badge>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  return role === "ADMIN" ? (
    <Badge variant="indigo">ADMIN</Badge>
  ) : (
    <Badge variant="outline">STAFF</Badge>
  );
}
