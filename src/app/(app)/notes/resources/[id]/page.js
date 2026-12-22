import { Suspense } from "react";
import { NoteResourceWorkspace } from "@/components/notes/resources/NoteResourceWorkspace";
import { SpeederLoader } from "@/components/common/SpeederLoader";

export const metadata = {
  title: "Resource Viewer — AI Notes Studio",
};

async function NoteResourceContent({ params }) {
  const { id } = await params;
  return <NoteResourceWorkspace generationId={id} />;
}

export default function NoteResourcePage({ params }) {
  return (
    <Suspense fallback={<SpeederLoader label="Opening saved study resource..." />}>
      <NoteResourceContent params={params} />
    </Suspense>
  );
}
