import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/audit/logger";

function sanitizeNextPath(next: string | null): string {
  if (!next) return "/";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const safeNext = sanitizeNextPath(searchParams.get("next"));

  if (!code && (!tokenHash || !type)) {
    return NextResponse.redirect(`${origin}/auth/login?error=missing_code`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/auth/login?error=unconfigured`);
  }

  let userId: string | null = null;
  let authError: string | null = null;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      authError = error?.message || "auth_callback_failed";
    } else {
      userId = data.user.id;
    }
  } else if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error || !data.user) {
      authError = error?.message || "auth_callback_failed";
    } else {
      userId = data.user.id;
    }
  }

  if (authError || !userId) {
    return NextResponse.redirect(
      `${origin}/auth/login?error=${encodeURIComponent(authError || "auth_callback_failed")}`
    );
  }

  try {
    await logActivity(supabase, {
      actorUserId: userId,
      eventType: "user.login",
      entityType: "session",
      entityId: userId,
      metadata: { method: code ? "auth_callback" : `otp_${type}` },
    });
  } catch {
    // Non-blocking audit log
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
