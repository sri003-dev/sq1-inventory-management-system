import { Mail, MapPin, Phone, User } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/format";
import { Supplier } from "@/types";

interface SupplierDetailModalProps {
  supplier: Supplier | null;
  onClose: () => void;
}

export function SupplierDetailModal({ supplier, onClose }: SupplierDetailModalProps) {
  if (!supplier) return null;

  return (
    <Dialog
      open={Boolean(supplier)}
      onClose={onClose}
      title={supplier.name}
      description={`Supplier ID #${supplier.id} • Added ${formatDate(supplier.created_at)}`}
    >
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/50 p-3">
          <span className="text-slate-500 dark:text-zinc-400">Linked Products</span>
          <Badge variant="indigo">{supplier.product_count} products</Badge>
        </div>

        <div className="space-y-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 p-3.5">
          <div className="flex items-center gap-2.5 text-slate-700 dark:text-zinc-300">
            <User className="h-4 w-4 text-slate-400 shrink-0" />
            <span>{supplier.contact_person}</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-700 dark:text-zinc-300">
            <Mail className="h-4 w-4 text-slate-400 shrink-0" />
            <span>{supplier.email}</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-700 dark:text-zinc-300">
            <Phone className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="font-mono-num">{supplier.phone}</span>
          </div>
          <div className="flex items-start gap-2.5 text-slate-700 dark:text-zinc-300">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            <span>{supplier.address}</span>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
