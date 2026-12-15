"use client";

import { useEffect } from "react";
import { ErrorFallbackCard } from "@/components/common/ErrorFallbackCard";

export default function RootError({ error, retry, reset }) {
  useEffect(() => {
    console.error("[StudyPlanner ErrorBoundary]", error?.digest || "client-error");
  }, [error]);

  return (
    <ErrorFallbackCard
      error={error}
      onRetry={() => (retry ? retry() : reset?.())}
      homeHref="/"
      homeLabel="Go to Home"
      fullScreen
    />
  );
}
