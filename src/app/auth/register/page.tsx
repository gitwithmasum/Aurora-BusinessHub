"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  Sparkles,
  User,
} from "lucide-react";
import { z } from "zod";
import { registerSchema } from "@/lib/validators/part2";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { useAuth } from "@/context/AuthContext";
import { AuroraBrandTitle, AuroraLogoMark } from "@/components/brand/AuroraLogo";
import { GoogleOAuthButton } from "@/components/auth/GoogleOAuthButton";
import {
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  GlassInput,
  useToast,
} from "@/components/ui";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { refreshAuth } = useAuth();
  const configured = isSupabaseConfigured();

  const [serverError, setServerError] = React.useState<string | null>(null);
  const [resendError, setResendError] = React.useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = React.useState<string | null>(null);
  const [resending, setResending] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setServerError(
        "Supabase environment variables are not configured (.env.local). Registration requires a connected Supabase project."
      );
      return;
    }

    const origin = window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
        data: {
          full_name: values.fullName.trim(),
        },
      },
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    // Supabase returns an empty identities array (with error=null and NO email sent)
    // when an account with this email already exists.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      setServerError(
        "An account with this email already exists. Please Sign In instead (or use Continue with Google / Forgot Password)."
      );
      return;
    }

    // If auto-confirm is enabled in Supabase, session is active immediately
    if (data.session) {
      await refreshAuth();
      toast({
        title: "Account created!",
        description: "Redirecting to Business Onboarding Wizard.",
        tone: "success",
      });
      router.push("/onboarding");
      router.refresh();
      return;
    }

    setResendError(null);
    setSubmittedEmail(values.email.trim());
  };

  const handleResendVerification = async () => {
    if (!submittedEmail) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setResending(true);
    setResendError(null);
    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: submittedEmail,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
        },
      });
      if (error) {
        setResendError(error.message);
        toast({ title: error.message, tone: "error" });
      } else {
        toast({
          title: "Verification email resent",
          description: `Check your Inbox & Spam folder at ${submittedEmail}.`,
          tone: "success",
        });
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center py-6">
      <GlassCard variant="elevated" className="w-full">
        <GlassCardHeader>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AuroraLogoMark className="h-10 w-10 rounded-[11px]" />
                <AuroraBrandTitle compact />
              </div>
              <GlassBadge tone={configured ? "success" : "warning"}>
                {configured ? "Verified Auth" : "Not Configured"}
              </GlassBadge>
            </div>
            <div>
              <GlassCardTitle className="text-xl">
                Create your Aurora BusinessHub account
              </GlassCardTitle>
              <GlassCardDescription>
                Register to provision your organization and configure your business workspace.
              </GlassCardDescription>
            </div>
          </div>
        </GlassCardHeader>

        <GlassCardContent>
          {submittedEmail ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--aurora-success)_18%,transparent)] text-[var(--aurora-success)]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--aurora-text-strong)]">
                  Verify your email
                </h3>
                <p className="text-xs text-[var(--aurora-text-muted)]">
                  We sent a verification link to <strong>{submittedEmail}</strong>.
                  Confirm your email to continue to Business Onboarding.
                </p>
                <p className="pt-1 text-[11px] text-[var(--aurora-text-muted)]">
                  Didn&apos;t receive it? Check <strong>Spam / Promotions</strong>, wait 60s, or sign in instantly with Google below.
                </p>
              </div>
              {resendError && (
                <div className="flex items-start gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--aurora-danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--aurora-danger)_14%,transparent)] p-3 text-left text-xs text-[var(--aurora-danger)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{resendError}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <GlassButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={resending}
                  onClick={() => void handleResendVerification()}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Resend Email
                </GlassButton>
                <Link href="/auth/login">
                  <GlassButton variant="primary" size="sm">
                    Back to Sign In
                  </GlassButton>
                </Link>
              </div>
              <div className="pt-2">
                <GoogleOAuthButton
                  nextPath="/onboarding"
                  label="Or Continue Instantly with Google"
                  onError={(msg) => setResendError(msg)}
                />
              </div>
            </div>
          ) : (
            <>
              {serverError && (
                <div className="mb-4 flex items-start gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--aurora-danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--aurora-danger)_14%,transparent)] p-3 text-xs text-[var(--aurora-danger)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{serverError}</span>
                </div>
              )}

              <GoogleOAuthButton
                nextPath="/onboarding"
                label="Continue with Google"
                onError={(msg) => setServerError(msg)}
              />

              <div className="relative my-4 flex items-center justify-center">
                <div className="h-[1px] w-full bg-white/[0.08]" />
                <span className="absolute bg-[var(--aurora-surface)] px-3 text-[11px] font-medium text-[var(--aurora-text-muted)]">
                  or create with email
                </span>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
                <FormField label="Full Name" error={errors.fullName?.message} required>
                  <GlassInput
                    autoComplete="name"
                    placeholder="Masum Billah"
                    leftIcon={<User className="h-4 w-4" />}
                    hasError={Boolean(errors.fullName)}
                    {...register("fullName")}
                  />
                </FormField>

                <FormField label="Work Email" error={errors.email?.message} required>
                  <GlassInput
                    type="email"
                    autoComplete="email"
                    placeholder="owner@company.com"
                    leftIcon={<Mail className="h-4 w-4" />}
                    hasError={Boolean(errors.email)}
                    {...register("email")}
                  />
                </FormField>

                <FormField
                  label="Password"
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
                  label="Confirm Password"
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
                  Create Account
                </GlassButton>

                <div className="text-center text-xs text-[var(--aurora-text-muted)]">
                  Already have an account?{" "}
                  <Link href="/auth/login" className="text-[var(--aurora-accent)] hover:underline">
                    Sign in
                  </Link>
                </div>
              </form>

              <div className="mt-4 border-t border-[var(--aurora-glass-border)] pt-4 text-center">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--aurora-text-muted)] transition-colors hover:text-[var(--aurora-accent)]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Continue in Guest Preview Mode
                </Link>
              </div>
            </>
          )}
        </GlassCardContent>
      </GlassCard>
    </div>
  );
}
