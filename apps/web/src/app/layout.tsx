import type { Metadata, Viewport } from "next";
import { BRAND } from "@snehita/shared";
import { Analytics } from "@/components/analytics";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${BRAND.name} · ${BRAND.tagline}`, template: `%s · ${BRAND.name}` },
  description: "Your AI-powered Bengaluru city companion: why to go, what to order, when to leave, and what else is nearby.",
  applicationName: BRAND.name,
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#060a1a" },
    { media: "(prefers-color-scheme: light)", color: "#f5f6fc" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Sets the theme before first paint to avoid a flash.
const themeScript = `try{var t=localStorage.getItem('snehita-theme');if(t!=='light'&&t!=='dark'){t='dark'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans text-fg">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-purple focus:px-3 focus:py-2 focus:text-white">
          Skip to content
        </a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
