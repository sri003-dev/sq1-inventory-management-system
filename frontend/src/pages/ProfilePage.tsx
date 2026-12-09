import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LogOut, ShieldCheck } from "lucide-react";

import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { PageHeader } from "@/components/shared/PageHeader";
import { RoleBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { User } from "@/types";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(120),
});

const passwordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required"),
    new_password: z.string().min(8, "New password must be at least 8 characters").max(128),
    confirm_password: z.string(),
  })
  .refine((d) => d.new_password === d.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? "" },
  });

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  });

  const onUpdateProfile = async (values: ProfileFormValues) => {
    try {
      const { data } = await api.put<User>("/profile", values);
      setUser(data);
      toast("Profile updated", { variant: "success" });
    } catch (err) {
      toast("Update failed", { description: getApiErrorMessage(err), variant: "error" });
    }
  };

  const onChangePassword = async (values: PasswordFormValues) => {
    try {
      await api.put("/profile/password", {
        current_password: values.current_password,
        new_password: values.new_password,
      });
      passwordForm.reset();
      toast("Password changed", {
        description: "Your password has been updated securely.",
        variant: "success",
      });
    } catch (err) {
      toast("Password change failed", {
        description: getApiErrorMessage(err),
        variant: "error",
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  if (!user) return null;

  return (
    <div>
      <PageHeader
        title="Profile & Security"
        description="Manage your account details, password, and active session."
        actions={
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Account Overview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-6 space-y-4 h-fit">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                {user.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">{user.email}</p>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-zinc-800 pt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-zinc-400">User ID</span>
              <span className="font-mono-num font-medium text-slate-900 dark:text-zinc-100">
                #{user.id}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-zinc-400">Assigned Role</span>
              <RoleBadge role={user.role} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-zinc-400">Account Created</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100">
                {formatDate(user.created_at)}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-zinc-900/70 border border-slate-200/80 dark:border-zinc-800 p-3 flex items-start gap-2.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <ShieldCheck className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
            <span>
              Roles are enforced server-side in PostgreSQL and cannot be modified from your profile.
            </span>
          </div>
        </div>

        {/* Forms */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 mb-4">
              Personal Information
            </h3>
            <form onSubmit={profileForm.handleSubmit(onUpdateProfile)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full name</Label>
                <Input id="profile-name" {...profileForm.register("name")} />
                {profileForm.formState.errors.name && (
                  <p className="text-[11px] text-rose-500">
                    {profileForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email address</Label>
                <Input id="profile-email" value={user.email} disabled />
              </div>
              <Button type="submit" isLoading={profileForm.formState.isSubmitting}>
                Save Name
              </Button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 mb-4">
              Change Password
            </h3>
            <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="curr-pw">Current password</Label>
                <Input
                  id="curr-pw"
                  type="password"
                  {...passwordForm.register("current_password")}
                />
                {passwordForm.formState.errors.current_password && (
                  <p className="text-[11px] text-rose-500">
                    {passwordForm.formState.errors.current_password.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-pw">New password</Label>
                  <Input
                    id="new-pw"
                    type="password"
                    {...passwordForm.register("new_password")}
                  />
                  {passwordForm.formState.errors.new_password && (
                    <p className="text-[11px] text-rose-500">
                      {passwordForm.formState.errors.new_password.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conf-pw">Confirm new password</Label>
                  <Input
                    id="conf-pw"
                    type="password"
                    {...passwordForm.register("confirm_password")}
                  />
                  {passwordForm.formState.errors.confirm_password && (
                    <p className="text-[11px] text-rose-500">
                      {passwordForm.formState.errors.confirm_password.message}
                    </p>
                  )}
                </div>
              </div>

              <Button type="submit" isLoading={passwordForm.formState.isSubmitting}>
                Update Password
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
