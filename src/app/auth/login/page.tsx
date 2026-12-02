"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { z } from "zod";
import { loginSchema } from "@/lib/validators/part2";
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

type LoginValues = z.infer<typeof loginSchema>;

function formatAuthCallbackError(code: string): string {
  switch (code) {
    case "missing_code":
      return "Verification link was incomplete or already used. Please sign in or request a new link.";
    case "unconfigured":
      return "Supabase authentication is not configured for this deployment.";
    case "auth_callback_failed":
      return "Authentication callback failed or expired. Please try signing in again.";
    default:
      return code;
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user, refreshAuth } = useAuth();
  const configured = isSupabaseConfigured();

  const [serverError, setServerError] = React.useState<string | null>(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [nextRedirect, setNextRedirect] = React.useState("/");

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errParam = params.get("error");
    if (errParam) {
      setServerError(formatAuthCallbackError(errParam));
    }
    const nextParam = params.get("next");
    if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
      setNextRedirect(nextParam);
    }
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setServerError(
        "Supabase environment variables are not configured (.env.local). Authentication cannot succeed without a live Supabase project."
      );
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error || !data.user) {
      setServerError(error?.message || "Invalid email or password.");
      return;
    }

    // Record login audit event (strictly non-blocking)
    void (async () => {
      try {
        await supabase.from("activity_logs").insert({
          actor_user_id: data.user.id,
          event_type: "user.login",
          entity_type: "session",
          entity_id: data.user.id,
          metadata: { method: "password" },
        });
      } catch {
        // Ignore non-critical audit log errors
      }
    })();

    await refreshAuth();

    toast({
      title: "Signed in to Aurora BusinessHub",
      description: "Live multi-tenant workspace synced.",
      tone: "success",
    });

    const params = new URLSearchParams(window.location.search);
    const nextPath = params.get("next");
    const safeNext =
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
        ? nextPath
        : "/";
    router.push(safeNext);
    router.refresh();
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
                {configured ? "Auth Ready" : "Not Configured"}
              </GlassBadge>
            </div>
            <div>
              <GlassCardTitle className="text-xl">
                Sign in to Aurora BusinessHub
              </GlassCardTitle>
              <GlassCardDescription>
                Access your multi-tenant workspace with organization-isolated RBAC.
              </GlassCardDescription>
            </div>
          </div>
        </GlassCardHeader>

        <GlassCardContent>
          {user ? (
            <div className="space-y-4 py-3 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--aurora-success)_18%,transparent)] text-[var(--aurora-success)]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--aurora-text-strong)]">
                  You&apos;re already signed in
                </h3>
                <p className="text-xs text-[var(--aurora-text-muted)]">
                  Signed in as <strong>{user.email}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link href="/">
                  <GlassButton variant="primary" size="sm">
                    Open Dashboard
                    <ArrowRight className="h-3.5 w-3.5" />
                  </GlassButton>
                </Link>
                <Link href="/profile">
                  <GlassButton variant="secondary" size="sm">
                    Manage Profile
                  </GlassButton>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {!configured && (
                <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--aurora-warning)_40%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_12%,transparent)] p-3 text-xs text-[var(--aurora-text-strong)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--aurora-warning)]" />
                  <div>
                    <strong>Environment setup required:</strong> Copy{" "}
                    <code>.env.example</code> to <code>.env.local</code> with your
                    Supabase URL and anon key to enable live sign-in.
                  </div>
                </div>
              )}

              {serverError && (
                <div className="mb-4 flex items-start gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--aurora-danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--aurora-danger)_14%,transparent)] p-3 text-xs text-[var(--aurora-danger)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{serverError}</span>
                </div>
              )}

              <GoogleOAuthButton
                nextPath={nextRedirect}
                onError={(msg) => setServerError(msg)}
              />

              <div className="relative my-4 flex items-center justify-center">
                <div className="h-[1px] w-full bg-white/[0.08]" />
                <span className="absolute bg-[var(--aurora-surface)] px-3 text-[11px] font-medium text-[var(--aurora-text-muted)]">
                  or continue with email
                </span>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <FormField label="Email Address" error={errors.email?.message} required>
                  <GlassInput
                    type="email"
                    autoComplete="email"
                    placeholder="owner@aurorascents.com"
                    leftIcon={<Mail className="h-4 w-4" />}
                    hasError={Boolean(errors.email)}
                    {...register("email")}
                  />
                </FormField>

                <FormField label="Password" error={errors.password?.message} required>
                  <GlassInput
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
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

                <div className="flex items-center justify-between text-xs">
                  <Link
                    href="/auth/forgot-password"
                    className="text-[var(--aurora-accent)] hover:underline"
                  >
                    Forgot password?
                  </Link>
                  <Link
                    href="/auth/register"
                    className="text-[var(--aurora-text-muted)] hover:text-[var(--aurora-text-strong)]"
                  >
                    Create account
                  </Link>
                </div>

                <GlassButton
                  type="submit"
                  variant="primary"
                  className="w-full"
                  loading={isSubmitting}
                >
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </GlassButton>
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
