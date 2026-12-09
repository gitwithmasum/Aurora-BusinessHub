import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — Aurora BusinessHub",
  description:
    "How Aurora BusinessHub collects, protects, and manages your account and multi-tenant business data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-8">
      <div className="aurora-glass rounded-[28px] p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Aurora BusinessHub Legal
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--aurora-text-muted)] transition-colors hover:text-[var(--aurora-text-strong)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to App
          </Link>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-[var(--aurora-text-strong)] sm:text-3xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[var(--aurora-text-muted)]">
          Effective Date: December 2026 · Aurora BusinessHub
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--aurora-text)]">
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--aurora-text-strong)]">
              1. Information We Collect
            </h2>
            <p className="text-[var(--aurora-text-muted)]">
              When you sign in to Aurora BusinessHub using email/password or Google
              OAuth, we collect your name, email address, and profile avatar solely to
              authenticate your session and provision your private business workspace.
              Operational records you enter (inventory, sales, invoices, expenses, and
              team memberships) are stored exclusively inside your tenant organization.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--aurora-text-strong)]">
              2. How We Use &amp; Protect Your Data
            </h2>
            <p className="text-[var(--aurora-text-muted)]">
              All database tables enforce strict PostgreSQL Row Level Security (RLS) so
              only authorized members of your organization can access your records. We
              never sell, rent, or share your personal or business data with third-party
              advertisers.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--aurora-text-strong)]">
              3. Google Sign-In &amp; OAuth Scopes
            </h2>
            <p className="text-[var(--aurora-text-muted)]">
              Google Sign-In requests only basic identity scopes (<code>openid</code>,{" "}
              <code>email</code>, and <code>profile</code>) to verify your identity and
              link your account. We do not access your Gmail messages, Google Drive, or
              contacts.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--aurora-text-strong)]">
              4. Data Deletion &amp; Contact
            </h2>
            <p className="text-[var(--aurora-text-muted)]">
              Organization owners may export backups or request permanent account and
              organization deletion at any time from OS Settings or by contacting our
              support team.
            </p>
          </section>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-[var(--aurora-glass-border)] pt-4 text-xs text-[var(--aurora-text-muted)]">
          <span>Aurora BusinessHub · Universal Business Operating System</span>
          <Link
            href="/terms"
            className="font-medium text-[var(--aurora-accent)] hover:underline"
          >
            Terms of Service →
          </Link>
        </div>
      </div>
    </div>
  );
}
