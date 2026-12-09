import { useCallback, useEffect, useState } from "react";
import { Eye, Search, Shield, UserCheck, UserX, Users } from "lucide-react";

import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { RoleBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { User, UserRole } from "@/types";

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [roleAction, setRoleAction] = useState<{ user: User; targetRole: UserRole } | null>(null);
  const [statusAction, setStatusAction] = useState<{ user: User; targetActive: boolean } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<{ items: User[]; total: number }>("/users", {
        params: { search: search || undefined },
      });
      setUsers(data.items);
    } catch (err) {
      toast("Failed to load users", {
        description: getApiErrorMessage(err),
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const confirmRoleChange = async () => {
    if (!roleAction) return;
    setSubmitting(true);
    try {
      await api.patch(`/users/${roleAction.user.id}/role`, {
        role: roleAction.targetRole,
      });
      toast("Role updated", {
        description: `${roleAction.user.name} is now ${roleAction.targetRole}.`,
        variant: "success",
      });
      setRoleAction(null);
      fetchUsers();
    } catch (err) {
      toast("Role update failed", { description: getApiErrorMessage(err), variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!statusAction) return;
    setSubmitting(true);
    try {
      await api.patch(`/users/${statusAction.user.id}/status`, {
        is_active: statusAction.targetActive,
      });
      toast(statusAction.targetActive ? "Account activated" : "Account deactivated", {
        variant: "success",
      });
      setStatusAction(null);
      fetchUsers();
    } catch (err) {
      toast("Status update failed", { description: getApiErrorMessage(err), variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Manage registered accounts, assign ADMIN or STAFF roles, and control access."
      />

      <div className="mb-4 max-w-md relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search users by name or email..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="No registered users match your search."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900/60 text-slate-500 dark:text-zinc-400 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const nextRole: UserRole = u.role === "ADMIN" ? "STAFF" : "ADMIN";

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-zinc-100">
                          {u.name}{" "}
                          {isSelf && (
                            <span className="text-[11px] text-indigo-500 font-normal">(You)</span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-4 py-3">
                        {u.is_active ? (
                          <Badge variant="success">Active</Badge>
                        ) : (
                          <Badge variant="danger">Inactive</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                        {formatDate(u.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDetailUser(u)}
                            title="View user details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isSelf}
                            onClick={() => setRoleAction({ user: u, targetRole: nextRole })}
                            title={
                              isSelf
                                ? "You cannot modify your own role"
                                : `Switch role to ${nextRole}`
                            }
                          >
                            <Shield className="h-3.5 w-3.5" />
                            Make {nextRole}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isSelf}
                            onClick={() =>
                              setStatusAction({ user: u, targetActive: !u.is_active })
                            }
                            title={
                              isSelf
                                ? "You cannot deactivate your own account"
                                : u.is_active
                                ? "Deactivate account"
                                : "Activate account"
                            }
                            className={
                              u.is_active
                                ? "text-rose-500 hover:text-rose-600"
                                : "text-emerald-500 hover:text-emerald-600"
                            }
                          >
                            {u.is_active ? (
                              <UserX className="h-3.5 w-3.5" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Details Modal */}
      <Dialog
        open={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        title={detailUser?.name ?? "User Details"}
        description={detailUser ? `User ID #${detailUser.id}` : undefined}
        maxWidth="max-w-md"
      >
        {detailUser && (
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-zinc-800">
              <span className="text-slate-500 dark:text-zinc-400">Email</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100">
                {detailUser.email}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-zinc-800">
              <span className="text-slate-500 dark:text-zinc-400">Role</span>
              <RoleBadge role={detailUser.role} />
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-zinc-800">
              <span className="text-slate-500 dark:text-zinc-400">Account Status</span>
              <Badge variant={detailUser.is_active ? "success" : "danger"}>
                {detailUser.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500 dark:text-zinc-400">Registered On</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100">
                {formatDate(detailUser.created_at)}
              </span>
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(roleAction)}
        onClose={() => setRoleAction(null)}
        onConfirm={confirmRoleChange}
        title="Change User Role"
        description={`Change ${roleAction?.user.name}'s role from ${roleAction?.user.role} to ${roleAction?.targetRole}?`}
        confirmLabel={`Confirm ${roleAction?.targetRole}`}
        variant="primary"
        isLoading={submitting}
      />

      <ConfirmDialog
        open={Boolean(statusAction)}
        onClose={() => setStatusAction(null)}
        onConfirm={confirmStatusChange}
        title={statusAction?.targetActive ? "Activate Account" : "Deactivate Account"}
        description={
          statusAction?.targetActive
            ? `Allow ${statusAction?.user.name} to sign in again?`
            : `Deactivate ${statusAction?.user.name}? Their active sessions will be revoked immediately.`
        }
        confirmLabel={statusAction?.targetActive ? "Activate" : "Deactivate"}
        variant={statusAction?.targetActive ? "primary" : "danger"}
        isLoading={submitting}
      />
    </div>
  );
}
