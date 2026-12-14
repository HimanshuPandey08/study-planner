import { Suspense } from "react";
import { connection } from "next/server";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { THEME_INIT_SCRIPT } from "@/lib/theme-utils";
import { getBootstrapData } from "@/lib/server/study-service";
import { formatSafeServerError } from "@/lib/server/api-helpers";
import { ThemeProvider } from "@/context/ThemeProvider";
import { AppProvider } from "@/context/AppProvider";
import { AppShell } from "@/components/layout/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Study Planner",
  description: "Personal-first study planning web application",
};

async function DatabaseBootstrap({ children }) {
  await connection();
  let initialData = null;
  let initialError = null;

  try {
    initialData = await getBootstrapData();
  } catch (err) {
    console.error(
      "[StudyPlanner SSR Bootstrap Error]",
      formatSafeServerError(err)
    );
    initialError =
      "Unable to connect to the database. Please check your connection and retry.";
  }

  return (
    <ThemeProvider initialTheme={initialData?.settings?.theme || null}>
      <AppProvider initialData={initialData} initialError={initialError}>
        <AppShell>{children}</AppShell>
      </AppProvider>
    </ThemeProvider>
  );
}

function BootstrapFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] text-[var(--text-secondary)] text-sm">
      Loading Study Planner...
    </div>
  );
}

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-[var(--background)] text-[var(--text-primary)]">
        <Suspense fallback={<BootstrapFallback />}>
          <DatabaseBootstrap>{children}</DatabaseBootstrap>
        </Suspense>
      </body>
    </html>
  );
}
