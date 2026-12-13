import { Suspense } from "react";
import { PlannerWorkspace } from "@/components/planner/PlannerWorkspace";

export default function PlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-[#E9ECF3] rounded-2xl p-6 text-sm text-[#788197]">
          Loading study planner...
        </div>
      }
    >
      <PlannerWorkspace />
    </Suspense>
  );
}
