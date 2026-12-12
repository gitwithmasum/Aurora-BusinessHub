"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

export function RouteProgressBar() {
  const pathname = usePathname();
  const [progress, setProgress] = React.useState(0);
  const [visible, setVisible] = React.useState(false);

  // Trigger instant visual progress when user clicks any internal navigation link
  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const anchor = (e.target as HTMLElement | null)?.closest("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto:")) {
        return;
      }
      if (href === pathname) return;
      setVisible(true);
      setProgress(35);
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [pathname]);

  // Complete smoothly whenever pathname finishes changing
  React.useEffect(() => {
    if (!visible) return;
    setProgress(100);
    const t = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 240);
    return () => window.clearTimeout(t);
  }, [pathname, visible]);

  // Gently advance progress while waiting on slow network
  React.useEffect(() => {
    if (!visible || progress >= 90) return;
    const t = window.setTimeout(() => {
      setProgress((p) => Math.min(88, p + 18));
    }, 180);
    return () => window.clearTimeout(t);
  }, [visible, progress]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[2.5px] overflow-hidden bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-sky-400 via-emerald-300 to-cyan-400 shadow-[0_0_12px_rgba(56,189,248,0.85)] transition-all duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
