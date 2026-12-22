import { Suspense } from "react";
import { NoteDocumentWorkspace } from "@/components/notes/NoteDocumentWorkspace";
import { SpeederLoader } from "@/components/common/SpeederLoader";

export const metadata = {
  title: "Document Workspace — AI Notes Studio",
};

async function NoteDocumentContent({ params }) {
  const { id } = await params;
  return <NoteDocumentWorkspace documentId={id} />;
}

export default function NoteDocumentPage({ params }) {
  return (
    <Suspense fallback={<SpeederLoader label="Loading document workspace..." />}>
      <NoteDocumentContent params={params} />
    </Suspense>
  );
}
