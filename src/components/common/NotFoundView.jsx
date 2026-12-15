"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, GraduationCap, Home, LayoutDashboard } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/common/Button";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import styles from "./NotFoundScene.module.css";

function CavemanFigure() {
  return (
    <div className={styles.caveman}>
      <div className={styles.leg}>
        <div className={styles.foot}>
          <div className={styles.fingers} />
        </div>
      </div>
      <div className={styles.leg}>
        <div className={styles.foot}>
          <div className={styles.fingers} />
        </div>
      </div>
      <div className={styles.shape}>
        <div className={styles.circle} />
        <div className={styles.circle} />
      </div>
      <div className={styles.head}>
        <div className={styles.eye}>
          <div className={styles.nose} />
        </div>
      </div>
      <div className={styles.armRight}>
        <div className={styles.club} />
      </div>
    </div>
  );
}

export function NotFoundView() {
  const router = useRouter();
  const { data: session } = useSession();

  const isAuthenticated = Boolean(session?.user?.id);
  const destinationHref = isAuthenticated ? "/dashboard" : "/";
  const destinationLabel = isAuthenticated ? "Go to Dashboard" : "Go to Home";

  const handleGoBack = () => {
    if (typeof window !== "undefined") {
      const hasSameOriginReferrer =
        document.referrer &&
        (() => {
          try {
            return new URL(document.referrer).origin === window.location.origin;
          } catch {
            return false;
          }
        })();

      if (window.history.length > 1 && hasSameOriginReferrer) {
        router.back();
        return;
      }
    }
    router.push(destinationHref);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <header className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        <Link
          href={destinationHref}
          className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]"
        >
          <div className="h-8 w-8 rounded-xl bg-[var(--accent-blue)] text-white flex items-center justify-center shadow-xs">
            <GraduationCap className="h-4 w-4" />
          </div>
          <span>Study Planner</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-12 text-center">
        <div className={styles.sceneWrapper} aria-hidden="true">
          <div className={styles.watermark}>404</div>
          <div className={styles.stageScale}>
            <div className={styles.container}>
              <CavemanFigure />
              <CavemanFigure />
            </div>
          </div>
        </div>

        <div className="mt-2 max-w-md space-y-3">
          <span className="inline-flex items-center rounded-full border border-[var(--accent-blue)]/25 bg-[var(--accent-blue)]/10 px-3 py-1 text-xs font-semibold text-[var(--accent-blue)]">
            404 • Error
          </span>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Page not found
          </h1>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            This route wandered off the study schedule. The page you&apos;re looking for doesn&apos;t exist, was moved, or the address is misspelled.
          </p>

          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <Link
              href={destinationHref}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white px-5 py-2.5 text-sm font-semibold shadow-xs transition-colors"
            >
              {isAuthenticated ? (
                <LayoutDashboard className="h-4 w-4" />
              ) : (
                <Home className="h-4 w-4" />
              )}
              {destinationLabel}
            </Link>

            <Button
              variant="secondary"
              size="lg"
              onClick={handleGoBack}
              className="w-full sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
