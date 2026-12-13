import { Suspense } from "react";
import { PlannerWorkspace } from "@/components/planner/PlannerWorkspace";

export default function PlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6 text-sm text-[var(--text-secondary)]">
          Loading study planner...
        </div>
      }
    >
      <PlannerWorkspace />
    </Suspense>
  );
}
