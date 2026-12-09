import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Layers, Lock } from "lucide-react";

import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/utils";
import { useToast } from "@/hooks/useToast";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

const resetSchema = z
  .object({
    new_password: z.string().min(8, "Password must be at least 8 characters").max(128),
    confirm_password: z.string(),
  })
  .refine((d) => d.new_password === d.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type ResetFormValues = z.infer<typeof resetSchema>;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (values: ResetFormValues) => {
    if (!token) {
      setServerError("Reset token is missing from the URL.");
      return;
    }
    setServerError(null);
    try {
      await api.post("/auth/reset-password", {
        token,
        new_password: values.new_password,
      });
      toast("Password updated", {
        description: "You can now sign in with your new password.",
        variant: "success",
      });
      navigate("/login");
    } catch (err) {
      setServerError(getApiErrorMessage(err, "Unable to reset password. Request a new link."));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="w-full max-w-[400px]">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Layers className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            StockFlow
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[var(--bg-surface)] p-6 sm:p-7 shadow-sm">
          <div className="mb-5">
            <h1 className="text-lg font-semibold text-slate-900 dark:text-zinc-50">
              Set a new password
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              Choose a strong password of at least 8 characters.
            </p>
          </div>

          {!token && (
            <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-600 dark:text-amber-400">
              No reset token found. Please open the link directly from your email or{" "}
              <Link to="/forgot-password" className="underline font-medium">
                request a new one
              </Link>
              .
            </div>
          )}

          {serverError && (
            <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-600 dark:text-rose-400">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new_password">New password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="new_password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 8 characters"
                  className="pl-9 pr-9"
                  {...register("new_password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.new_password && (
                <p className="text-[11px] text-rose-500">{errors.new_password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm_password">Confirm new password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="confirm_password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter password"
                  className="pl-9"
                  {...register("confirm_password")}
                />
              </div>
              {errors.confirm_password && (
                <p className="text-[11px] text-rose-500">{errors.confirm_password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" isLoading={isSubmitting} disabled={!token}>
              Reset password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
