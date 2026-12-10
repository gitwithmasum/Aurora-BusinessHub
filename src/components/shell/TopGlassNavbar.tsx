"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  CalendarClock,
  Check,
  Globe,
  Menu,
  Palette,
  Plus,
  Search,
  Zap,
} from "lucide-react";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { ALL_NAV_ITEMS } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import { canAccessRoute, hasPermission, type PermissionKey } from "@/lib/auth/rbac";
import { THEME_LIST } from "@/lib/theme/themes";
import { getDemoNotifications } from "@/data/demo/executive-dashboard";
import { getProductsSampleForIndustry } from "@/data/demo/industry-profiles";
import { getSalesCrmSampleForIndustry } from "@/data/demo/sales-crm-sample";
import { getSupplyLogisticsSampleForIndustry } from "@/data/demo/supply-logistics-sample";
import { cn } from "@/lib/utils/cn";
import {
  GlassBadge,
  GlassButton,
  GlassDialog,
  SearchInput,
  useToast,
} from "@/components/ui";

export function TopGlassNavbar() {
  const router = useRouter();
  const { user, profile, activeOrg } = useAuth();
  const { themeId, setThemeId, language, setLanguage } = useTheme();
  const { setMobileDrawerOpen, activeWorkspace } = useWorkspace();
  const activeIndustry = resolveIndustryKey(
    activeOrg?.categorySlug,
    activeWorkspace.industryKey
  );
  const demoNotifications = React.useMemo(
    () => getDemoNotifications(activeIndustry),
    [activeIndustry]
  );
  const [demoNotifsRead, setDemoNotifsRead] = React.useState(false);
  React.useEffect(() => {
    setDemoNotifsRead(false);
  }, [activeIndustry]);
  const { toast } = useToast();

  const [now, setNow] = React.useState<string>("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchScope, setSearchScope] = React.useState("all");
  const [liveResults, setLiveResults] = React.useState<
    { type: string; id: string; title: string; subtitle: string; href: string }[]
  >([]);
  const [liveNotifs, setLiveNotifs] = React.useState<
    { id: string; title: string; message: string; is_read: boolean; action_url: string | null; created_at: string }[]
  >([]);
  const [themeMenuOpen, setThemeMenuOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = React.useState(false);
  const controlsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!activeOrg) {
      setLiveNotifs([]);
      return;
    }
    fetch(`/api/notifications?organizationId=${activeOrg.organizationId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.notifications) setLiveNotifs(json.notifications);
      })
      .catch(() => {});
  }, [activeOrg]);

  React.useEffect(() => {
    if (!searchOpen || !activeOrg || searchQuery.trim().length < 2) {
      setLiveResults([]);
      return;
    }
    const t = setTimeout(() => {
      fetch(
        `/api/search?organizationId=${activeOrg.organizationId}&q=${encodeURIComponent(
          searchQuery.trim()
        )}&scope=${searchScope}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => setLiveResults(json?.results ?? []))
        .catch(() => setLiveResults([]));
    }, 180);
    return () => clearTimeout(t);
  }, [searchOpen, activeOrg, searchQuery, searchScope]);

  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
        setNotifOpen(false);
        setQuickCreateOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setThemeMenuOpen(false);
        setNotifOpen(false);
        setQuickCreateOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  React.useEffect(() => {
    const updateClock = () => {
      setNow(
        new Intl.DateTimeFormat("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date())
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const quickCreateActions = React.useMemo(() => {
    const all: { label: string; href: string; perm: PermissionKey }[] = [
      { label: "Quick POS Sale", href: "/sales?action=new", perm: "sales.write" },
      { label: "Add Product", href: "/products?action=new", perm: "products.write" },
      { label: "New Purchase Order", href: "/purchases?action=new", perm: "purchases.write" },
      { label: "Record Expense", href: "/expenses?action=new", perm: "finance.write" },
      { label: "Import & Duty Estimate", href: "/import-management", perm: "purchases.read" },
    ];
    if (!activeOrg) return all;
    return all.filter((act) =>
      hasPermission(activeOrg.roleKey, act.perm, activeOrg.customPermissions)
    );
  }, [activeOrg]);

  const filteredNav = React.useMemo(() => {
    const base = activeOrg
      ? ALL_NAV_ITEMS.filter((item) =>
          canAccessRoute(
            activeOrg.roleKey,
            item.href,
            activeOrg.customPermissions
          )
        )
      : ALL_NAV_ITEMS;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base.slice(0, 6);
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [activeOrg, searchQuery]);

  const osCommands = React.useMemo(() => {
    const actionCommands: {
      id: string;
      label: string;
      subtitle: string;
      badge: string;
      perm: PermissionKey;
      run: () => void;
    }[] = [
      {
        id: "cmd-pos",
        label: "Quick POS Sale",
        subtitle: "Open Sales Register & Quick POS checkout drawer",
        badge: "Action",
        perm: "sales.write",
        run: () => router.push("/sales?action=new"),
      },
      {
        id: "cmd-product",
        label: "Add New Product",
        subtitle: "Create a new catalog SKU with pricing & barcode",
        badge: "Action",
        perm: "products.write",
        run: () => router.push("/products?action=new"),
      },
      {
        id: "cmd-po",
        label: "New Purchase Order",
        subtitle: "Draft a supplier PO for inventory replenishment",
        badge: "Action",
        perm: "purchases.write",
        run: () => router.push("/purchases?action=new"),
      },
      {
        id: "cmd-expense",
        label: "Record Expense",
        subtitle: "Log an operating cost with budget guard check",
        badge: "Action",
        perm: "finance.write",
        run: () => router.push("/expenses?action=new"),
      },
    ];
    const allowedActions = activeOrg
      ? actionCommands.filter((c) =>
          hasPermission(activeOrg.roleKey, c.perm, activeOrg.customPermissions)
        )
      : actionCommands;

    const allCommands: {
      id: string;
      label: string;
      subtitle: string;
      badge: string;
      run: () => void;
    }[] = [
      ...allowedActions,
      ...THEME_LIST.map((t) => ({
        id: `cmd-theme-${t.id}`,
        label: `Switch Theme: ${t.name}`,
        subtitle: t.subtitle,
        badge: "Theme",
        run: () => {
          setThemeId(t.id);
          toast({ title: `Theme: ${t.name}`, description: t.subtitle, tone: "success" });
        },
      })),
      {
        id: "cmd-lang",
        label: `Toggle Language (${language === "en" ? "Switch to বাংলা" : "Switch to English"})`,
        subtitle: "Instant shell localization toggle",
        badge: "OS",
        run: () => {
          const next = language === "en" ? "bn" : "en";
          setLanguage(next);
          toast({
            title: next === "bn" ? "Language: বাংলা" : "Language: English",
            tone: "info",
          });
        },
      },
    ];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allCommands.slice(0, 4);
    return allCommands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.badge.toLowerCase().includes(q)
    );
  }, [activeOrg, searchQuery, router, setThemeId, language, setLanguage, toast]);

  const previewRecordResults = React.useMemo(() => {
    if (activeOrg) return [];
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 1) return [];

    const results: { type: string; id: string; title: string; subtitle: string; href: string }[] = [];
    const productsBundle = getProductsSampleForIndustry(activeIndustry);
    const salesBundle = getSalesCrmSampleForIndustry(activeIndustry);
    const supplyBundle = getSupplyLogisticsSampleForIndustry(activeIndustry);

    for (const p of productsBundle.products) {
      if (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      ) {
        results.push({
          type: "Product",
          id: p.id,
          title: p.name,
          subtitle: `SKU: ${p.sku} · ৳${Number(p.selling_price).toLocaleString("en-US")}`,
          href: "/products",
        });
      }
    }
    const customerNameMap = new Map(
      salesBundle.customers.map((c) => [c.id, c.full_name])
    );
    for (const c of salesBundle.customers) {
      if (
        c.full_name.toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q) ||
        (c.segment ?? "").toLowerCase().includes(q)
      ) {
        results.push({
          type: "Customer",
          id: c.id,
          title: c.full_name,
          subtitle: `${c.segment.toUpperCase()} · ${c.phone ?? "No phone"}`,
          href: "/customers",
        });
      }
    }
    for (const s of salesBundle.sales) {
      const custName = s.customer_id
        ? customerNameMap.get(s.customer_id) ?? "Customer"
        : "Walk-in";
      if (
        s.invoice_number.toLowerCase().includes(q) ||
        custName.toLowerCase().includes(q)
      ) {
        results.push({
          type: "Invoice",
          id: s.id,
          title: s.invoice_number,
          subtitle: `${custName} · ৳${Number(s.grand_total).toLocaleString("en-US")} (${s.payment_status})`,
          href: "/sales",
        });
      }
    }
    for (const sup of supplyBundle.suppliers) {
      if (
        sup.name.toLowerCase().includes(q) ||
        (sup.country ?? "").toLowerCase().includes(q)
      ) {
        results.push({
          type: "Supplier",
          id: sup.id,
          title: sup.name,
          subtitle: `${sup.country ?? "Global"} · ${sup.incoterm} · ${sup.lead_time_days}d lead`,
          href: "/suppliers",
        });
      }
    }
    return results.slice(0, 8);
  }, [activeOrg, activeIndustry, searchQuery]);

  const hasUnreadNotifs = activeOrg
    ? liveNotifs.some((n) => !n.is_read)
    : !demoNotifsRead && demoNotifications.length > 0;

  const handleQuickAction = (label: string, href: string) => {
    setQuickCreateOpen(false);
    router.push(href);
  };

  return (
    <>
      <header className="sticky top-4 z-30 mb-5">
        <div className="aurora-glass flex flex-nowrap items-center justify-between gap-2 rounded-[24px] px-3 py-2 sm:px-4">
          {/* Left: Mobile Menu + Compact Search Capsule */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <GlassButton
              variant="capsule"
              size="icon"
              aria-label="Open navigation menu"
              className="h-9 w-9 shrink-0 lg:hidden"
              onClick={() => setMobileDrawerOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </GlassButton>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search (Ctrl+K)"
              title={
                language === "bn"
                  ? "সার্চ করুন (Ctrl+K)"
                  : "Search (Ctrl+K)"
              }
              className="group flex h-9 shrink-0 items-center gap-2 rounded-full border border-[var(--aurora-glass-border)] bg-[var(--aurora-glass-bg-subtle)] px-2.5 text-xs text-[var(--aurora-text-muted)] transition-all hover:border-[color-mix(in_srgb,var(--aurora-accent)_40%,transparent)] hover:bg-[var(--aurora-glass-bg)] hover:text-[var(--aurora-text-strong)] sm:px-3"
            >
              <Search className="h-3.5 w-3.5 text-[var(--aurora-accent)] transition-transform group-hover:scale-110" />
              <span className="hidden text-[12px] md:inline">
                {language === "bn" ? "অনুসন্ধান..." : "Search..."}
              </span>
              <kbd className="hidden rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--aurora-text-muted)] 2xl:inline">
                Ctrl+K
              </kbd>
            </button>
          </div>

          {/* Right: Capsule Controls (flex-nowrap to completely prevent wrapping on zoom) */}
          <div
            ref={controlsRef}
            className="ml-auto flex min-w-0 flex-nowrap items-center justify-end gap-1.5 sm:gap-2"
          >
            {/* Workspace Selector Capsule */}
            <WorkspaceSwitcher variant="navbar" />

            {/* Live Date & Time Capsule (visible only on ultra-wide screens to protect navbar space) */}
            <div className="aurora-capsule hidden h-9 shrink-0 items-center gap-1.5 px-3 text-xs text-[var(--aurora-text-muted)] 2xl:flex">
              <CalendarClock className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
              <span className="timestamp text-[12px] font-semibold text-[var(--aurora-text-strong)]">
                {now || "Loading..."}
              </span>
            </div>

            {/* Quick-Create Capsule (hidden for read-only roles with 0 write actions) */}
            {quickCreateActions.length > 0 && (
              <div className="relative shrink-0">
                <GlassButton
                  variant="primary"
                  size="sm"
                  className="h-9 shrink-0 rounded-full px-2.5 text-[13px] font-semibold sm:px-3.5"
                  onClick={() => {
                    setQuickCreateOpen((v) => !v);
                    setThemeMenuOpen(false);
                    setNotifOpen(false);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">Quick Create</span>
                </GlassButton>

                {quickCreateOpen && (
                  <div className="aurora-glass-elevated absolute right-0 mt-2 w-60 rounded-[20px] p-2 z-40">
                    <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--aurora-text-muted)]">
                      Quick Create
                    </div>
                    {quickCreateActions.map((act) => (
                      <button
                        key={act.label}
                        type="button"
                        onClick={() => handleQuickAction(act.label, act.href)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--aurora-text-strong)] transition-colors hover:bg-[var(--aurora-glass-bg-subtle)]"
                      >
                        <span>{act.label}</span>
                        <Plus className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Language Switcher Capsule */}
            <GlassButton
              variant="capsule"
              size="sm"
              className="h-9 shrink-0 px-2.5 text-[12px] font-bold sm:px-3 sm:text-[13px]"
              aria-label="Toggle language"
              onClick={() => {
                const next = language === "en" ? "bn" : "en";
                setLanguage(next);
                toast({
                  title:
                    next === "bn"
                      ? "Language: বাংলা (Partial Shell Preview)"
                      : "Language: English",
                  tone: "info",
                });
              }}
            >
              <Globe className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
              <span className="uppercase">{language}</span>
            </GlassButton>

            {/* Theme Switcher Capsule */}
            <div className="relative shrink-0">
              <GlassButton
                variant="capsule"
                size="icon"
                aria-label="Switch color theme"
                className="h-9 w-9 shrink-0"
                onClick={() => {
                  setThemeMenuOpen((v) => !v);
                  setNotifOpen(false);
                  setQuickCreateOpen(false);
                }}
              >
                <Palette className="h-4 w-4 text-[var(--aurora-accent)]" />
              </GlassButton>

              {themeMenuOpen && (
                <div className="aurora-glass-elevated absolute right-0 mt-2 w-64 rounded-[22px] p-2.5 z-40">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--aurora-text-muted)]">
                    Aurora Theme System
                  </div>
                  <div className="mt-1 space-y-1">
                    {THEME_LIST.map((t) => {
                      const active = t.id === themeId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setThemeId(t.id);
                            setThemeMenuOpen(false);
                            toast({
                              title: `Theme: ${t.name}`,
                              description: t.subtitle,
                              tone: "success",
                            });
                          }}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between rounded-2xl px-2.5 py-2 text-left transition-colors",
                            active
                              ? "bg-[var(--aurora-glass-bg)] border border-[var(--aurora-glass-border-strong)]"
                              : "hover:bg-[var(--aurora-glass-bg-subtle)]"
                          )}
                        >
                          <div>
                            <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                              {t.name}
                            </div>
                            <div className="text-[10px] text-[var(--aurora-text-muted)]">
                              {t.subtitle}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            {t.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="h-3.5 w-3.5 rounded-full border border-white/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                            {active && (
                              <Check className="ml-1 h-3.5 w-3.5 text-[var(--aurora-accent)]" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Notification Center Capsule */}
            <div className="relative shrink-0">
              <GlassButton
                variant="capsule"
                size="icon"
                aria-label="Open notifications"
                className="h-9 w-9 shrink-0"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setThemeMenuOpen(false);
                  setQuickCreateOpen(false);
                }}
              >
                <Bell className="h-4 w-4" />
                {hasUnreadNotifs && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--aurora-warning)]" />
                )}
              </GlassButton>

              {notifOpen && (
                <div className="aurora-glass-elevated absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-[22px] p-3 z-40">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      Notification Center
                    </span>
                    {activeOrg ? (
                      <button
                        type="button"
                        onClick={() => {
                          fetch("/api/notifications", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              organizationId: activeOrg.organizationId,
                              markAllRead: true,
                            }),
                          });
                          setLiveNotifs((prev) =>
                            prev.map((n) => ({ ...n, is_read: true }))
                          );
                        }}
                        className="cursor-pointer text-[10px] font-medium text-[var(--aurora-accent)] hover:underline"
                      >
                        Mark all read
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        {!demoNotifsRead && (
                          <button
                            type="button"
                            onClick={() => {
                              setDemoNotifsRead(true);
                              toast({
                                title: "All alerts marked read",
                                tone: "info",
                              });
                            }}
                            className="cursor-pointer text-[10px] font-medium text-[var(--aurora-accent)] hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                        <GlassBadge tone={demoNotifsRead ? "neutral" : "warning"}>
                          {demoNotifsRead ? "Cleared" : "Live Alerts"}
                        </GlassBadge>
                      </div>
                    )}
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {activeOrg ? (
                      liveNotifs.length === 0 ? (
                        <div className="p-3 text-center text-xs text-[var(--aurora-text-muted)]">
                          No active notifications for {activeOrg.organizationName}.
                        </div>
                      ) : (
                        liveNotifs.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.action_url) router.push(n.action_url);
                            }}
                            className="aurora-glass-subtle w-full cursor-pointer rounded-2xl p-2.5 text-left text-xs transition-colors hover:bg-[var(--aurora-glass-bg)]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--aurora-text-strong)]">
                                {n.title}
                              </span>
                              {!n.is_read && <GlassBadge tone="info">New</GlassBadge>}
                            </div>
                            <p className="mt-1 text-[11px] text-[var(--aurora-text-muted)]">
                              {n.message}
                            </p>
                          </button>
                        ))
                      )
                    ) : (
                      demoNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            if (n.href) router.push(n.href);
                          }}
                          className={cn(
                            "aurora-glass-subtle w-full cursor-pointer rounded-2xl p-2.5 text-left text-xs transition-colors hover:bg-[var(--aurora-glass-bg)]",
                            demoNotifsRead && "opacity-70"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[var(--aurora-text-strong)]">
                              {n.title}
                            </span>
                            <span className="flex items-center gap-1 text-[10px] text-[var(--aurora-text-muted)]">
                              {n.time}
                              {n.href && <ArrowUpRight className="h-3 w-3 text-[var(--aurora-accent)]" />}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--aurora-text-muted)]">
                            {n.detail}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar Capsule */}
            <Link
              href={user ? "/profile" : "/auth/login"}
              className="aurora-capsule flex h-9 shrink-0 items-center gap-2 pl-1.5 pr-2.5 transition-all hover:border-[var(--aurora-glass-border-strong)] sm:pr-3"
            >
              {user && profile?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName || "Profile"}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-full object-cover ring-1 ring-white/20"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--aurora-accent)] text-[10px] font-bold text-[var(--aurora-accent-contrast)]">
                  {(user ? profile?.fullName || user.email || "U" : "MB")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              )}
              <span className="hidden text-[12.5px] font-semibold text-[var(--aurora-text-strong)] xl:inline">
                {user ? "Profile" : "Sign In"}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Global Search & Command Palette */}
      <GlassDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Command & Record Palette"
        description={
          activeOrg
            ? `Searching commands, modules & live records in ${activeOrg.organizationName}`
            : `Instant commands, modules & ${activeWorkspace.name} records (SKU, Customers, Invoices, Suppliers)`
        }
        maxWidth="md"
      >
        <div className="space-y-4">
          <SearchInput
            autoFocus
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Type a command, theme, SKU, customer, invoice, or module..."
          />
          {activeOrg && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "all", label: "All" },
                { key: "products", label: "Products" },
                { key: "customers", label: "Customers" },
                { key: "suppliers", label: "Suppliers" },
                { key: "orders", label: "Orders" },
                { key: "invoices", label: "Invoices" },
                { key: "purchase_orders", label: "POs" },
                { key: "transactions", label: "Transactions" },
              ].map((s) => (
                <GlassButton
                  key={s.key}
                  size="sm"
                  variant={searchScope === s.key ? "primary" : "ghost"}
                  className="h-7 rounded-full px-2.5 text-[11px]"
                  onClick={() => setSearchScope(s.key)}
                >
                  {s.label}
                </GlassButton>
              ))}
            </div>
          )}

          {osCommands.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--aurora-text-muted)]">
                <Zap className="h-3 w-3 text-[var(--aurora-accent)]" />
                Instant OS Commands
              </div>
              {osCommands.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                    cmd.run();
                  }}
                  className="aurora-glass-subtle flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-2 text-left transition-colors hover:bg-[var(--aurora-glass-bg)]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      {cmd.label}
                    </div>
                    <div className="truncate text-[11px] text-[var(--aurora-text-muted)]">
                      {cmd.subtitle}
                    </div>
                  </div>
                  <GlassBadge tone="accent">{cmd.badge}</GlassBadge>
                </button>
              ))}
            </div>
          )}

          {liveResults.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--aurora-text-muted)]">
                Database Records ({liveResults.length})
              </div>
              {liveResults.map((res) => (
                <button
                  key={`${res.type}-${res.id}`}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    router.push(res.href);
                  }}
                  className="aurora-glass-subtle flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-2 text-left transition-colors hover:bg-[var(--aurora-glass-bg)]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      {res.title}
                    </div>
                    <div className="truncate text-[11px] text-[var(--aurora-text-muted)]">
                      {res.subtitle}
                    </div>
                  </div>
                  <GlassBadge tone="accent">{res.type}</GlassBadge>
                </button>
              ))}
            </div>
          )}

          {previewRecordResults.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--aurora-text-muted)]">
                Workspace Records ({previewRecordResults.length})
              </div>
              {previewRecordResults.map((res) => (
                <button
                  key={`preview-${res.type}-${res.id}`}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                    router.push(res.href);
                  }}
                  className="aurora-glass-subtle flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-2 text-left transition-colors hover:bg-[var(--aurora-glass-bg)]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      {res.title}
                    </div>
                    <div className="truncate text-[11px] text-[var(--aurora-text-muted)]">
                      {res.subtitle}
                    </div>
                  </div>
                  <GlassBadge tone="info">{res.type}</GlassBadge>
                </button>
              ))}
            </div>
          )}

          {filteredNav.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--aurora-text-muted)]">
                OS Modules
              </div>
              {filteredNav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                    router.push(item.href);
                  }}
                  className="aurora-glass-subtle flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors hover:border-[var(--aurora-glass-border-strong)] hover:bg-[var(--aurora-glass-bg)]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      {item.label}
                    </div>
                    <div className="truncate text-[11px] text-[var(--aurora-text-muted)]">
                      {item.description}
                    </div>
                  </div>
                  <GlassBadge tone={item.href === "/" ? "success" : "info"}>
                    {item.phase}
                  </GlassBadge>
                </button>
              ))}
            </div>
          )}
        </div>
      </GlassDialog>
    </>
  );
}

export { TopGlassNavbar as GlassNavbar };
