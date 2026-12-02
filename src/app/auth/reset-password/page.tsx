"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock } from "lucide-react";
import { z } from "zod";
import { resetPasswordSchema } from "@/lib/validators/part2";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuroraBrandTitle, AuroraLogoMark } from "@/components/brand/AuroraLogo";
import {
  FormField,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  GlassInput,
  useToast,
} from "@/components/ui";

type ResetValues = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (values: ResetValues) => {
    setServerError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setServerError("Supabase is not configured in .env.local.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    toast({
      title: "Password updated",
      description: "You can now continue with your updated credentials.",
      tone: "success",
    });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center py-6">
      <GlassCard variant="elevated" className="w-full">
        <GlassCardHeader>
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <AuroraLogoMark className="h-10 w-10 rounded-[11px]" />
              <AuroraBrandTitle compact />
            </div>
            <div>
              <GlassCardTitle className="text-xl">Reset Password</GlassCardTitle>
              <GlassCardDescription>
                Choose a strong new password for your Aurora BusinessHub account.
              </GlassCardDescription>
            </div>
          </div>
        </GlassCardHeader>
        <GlassCardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div className="flex items-start gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--aurora-danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--aurora-danger)_14%,transparent)] p-3 text-xs text-[var(--aurora-danger)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <FormField
              label="New Password"
              hint="Min 8 chars, at least 1 uppercase letter & 1 number"
              error={errors.password?.message}
              required
            >
              <GlassInput
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                leftIcon={<Lock className="h-4 w-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="cursor-pointer text-[var(--aurora-text-muted)] transition-colors hover:text-[var(--aurora-text-strong)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
                hasError={Boolean(errors.password)}
                {...register("password")}
              />
            </FormField>

            <FormField
              label="Confirm New Password"
              error={errors.confirmPassword?.message}
              required
            >
              <GlassInput
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                leftIcon={<Lock className="h-4 w-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                    className="cursor-pointer text-[var(--aurora-text-muted)] transition-colors hover:text-[var(--aurora-text-strong)]"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
                hasError={Boolean(errors.confirmPassword)}
                {...register("confirmPassword")}
              />
            </FormField>

            <GlassButton
              type="submit"
              variant="primary"
              className="w-full"
              loading={isSubmitting}
            >
              Update Password
            </GlassButton>

            <div className="text-center">
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--aurora-text-muted)] transition-colors hover:text-[var(--aurora-text-strong)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </Link>
            </div>
          </form>
        </GlassCardContent>
      </GlassCard>
    </div>
  );
}
