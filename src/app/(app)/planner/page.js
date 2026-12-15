import { Suspense } from "react";
import { PlannerWorkspace } from "@/components/planner/PlannerWorkspace";
import { SpeederLoader } from "@/components/common/SpeederLoader";

export default function PlannerPage() {
  return (
    <Suspense fallback={<SpeederLoader label="Loading study planner..." />}>
      <PlannerWorkspace />
    </Suspense>
  );
}
