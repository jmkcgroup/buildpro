import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { appConfig } from "@/lib/config";
import { themeInitScript } from "@/lib/theme";
import { FlowPanel } from "@/components/flow-panel";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${appConfig.dashboardTitle} | ${appConfig.companyName}`,
    template: `%s | ${appConfig.shortName}`, // browser tab: "Projects | BuildPro"
  },
  description: "Construction site management - Super Admin dashboard",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* runs before paint so the saved theme applies without a flash */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full font-sans">
        {children}<FlowPanel roles={["Super Admin"]} />
      </body>
    </html>
  );
}
