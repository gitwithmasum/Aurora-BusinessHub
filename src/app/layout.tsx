import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { WorkspaceProvider } from "@/context/WorkspaceContext";
import { ToastProvider } from "@/components/ui";
import { AppShell } from "@/components/shell/AppShell";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#06141b" },
    { media: "(prefers-color-scheme: light)", color: "#f1f7f7" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://aurora-business-hub.vercel.app"),
  title: "Aurora BusinessHub",
  description:
    "Universal Glassmorphism Business Management, Multi-Warehouse Inventory, Omnichannel Commerce & AI Analytics Platform.",
  applicationName: "Aurora BusinessHub",
  manifest: "/manifest.webmanifest",
  verification: {
    google: "c-A2Ds3_W97VVHPKq-VJPidyD8pPx0neC-wbRdOuNJc",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Aurora BusinessHub",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon.ico" }],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="midnight-blue" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          <AuthProvider>
            <WorkspaceProvider>
              <ToastProvider>
                <AppShell>{children}</AppShell>
              </ToastProvider>
            </WorkspaceProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
