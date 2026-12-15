"use client";

import { useEffect } from "react";
import { ErrorFallbackCard } from "@/components/common/ErrorFallbackCard";

export default function WorkspaceError({ error, retry, reset }) {
  useEffect(() => {
    console.error("[StudyPlanner WorkspaceError]", error?.digest || "workspace-error");
  }, [error]);

  return (
    <ErrorFallbackCard
      error={error}
      onRetry={() => (retry ? retry() : reset?.())}
      homeHref="/dashboard"
      homeLabel="Go to Dashboard"
    />
  );
}
