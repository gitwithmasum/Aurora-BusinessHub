import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service — Aurora BusinessHub",
  description:
    "Terms governing use of the Aurora BusinessHub universal business management platform.",
};

export default function TermsOfServicePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-8">
      <div className="aurora-glass rounded-[28px] p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
            <FileText className="h-3.5 w-3.5" />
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
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-[var(--aurora-text-muted)]">
          Effective Date: December 2026 · Aurora BusinessHub
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--aurora-text)]">
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--aurora-text-strong)]">
              1. Acceptance of Terms
            </h2>
            <p className="text-[var(--aurora-text-muted)]">
              By creating an account or accessing Aurora BusinessHub, you agree to use
              the platform for lawful commercial operations and maintain the security of
              your sign-in credentials and team role permissions.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--aurora-text-strong)]">
              2. Data Ownership
            </h2>
            <p className="text-[var(--aurora-text-muted)]">
              You retain 100% ownership of all catalog, inventory, financial, supplier,
              and customer data stored inside your workspace. You may export your records
              at any time via CSV, Excel, PDF, or JSON backup.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--aurora-text-strong)]">
              3. Service Availability
            </h2>
            <p className="text-[var(--aurora-text-muted)]">
              We strive to keep Aurora BusinessHub fast, secure, and reliable, with
              continuous updates and database backups. Financial and tax calculations
              provided by the platform should be reviewed by your qualified accountant.
            </p>
          </section>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-[var(--aurora-glass-border)] pt-4 text-xs text-[var(--aurora-text-muted)]">
          <span>Aurora BusinessHub · Universal Business Operating System</span>
          <Link
            href="/privacy"
            className="font-medium text-[var(--aurora-accent)] hover:underline"
          >
            ← Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}
