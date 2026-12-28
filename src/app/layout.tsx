import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SerwistProvider } from "@serwist/turbopack/react";
import { EnvBadge } from "@/components/env-badge";
import { OnlineRefresh } from "@/components/online-refresh";
import { APP_NAME, APP_SHORT_NAME } from "@/lib/app-env";
import "./globals.css";

// design/DESIGN.md §3. Variable font (200–800), self-hosted by next/font;
// mapped to Tailwind's --font-sans in globals.css.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Todos, streaks and workouts.",
  robots: { index: false, follow: false }, // private app; also X-Robots-Tag
  appleWebApp: {
    capable: true,
    title: APP_SHORT_NAME,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#FAFBF5",
  // Lets content extend under the iPhone notch/home bar; pair with
  // env(safe-area-inset-*) padding when the tab bar is built.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV === "development"}
          // A full reload on reconnect would throw away open sheets and
          // unsaved edits; OnlineRefresh refetches data in place instead.
          reloadOnOnline={false}
        >
          <EnvBadge />
          <OnlineRefresh />
          {children}
        </SerwistProvider>
      </body>
    </html>
  );
}
