import { Suspense } from "react";
import { connection } from "next/server";
import { getWorkspaceAuthState } from "@/lib/auth-server";
import { getBootstrapData } from "@/lib/server/study-service";
import { formatSafeServerError } from "@/lib/server/api-helpers";
import { AppProvider } from "@/context/AppProvider";
import { AppShell } from "@/components/layout/AppShell";
import { DatabaseUnavailableState } from "@/components/layout/DatabaseUnavailableState";
import { SpeederLoader } from "@/components/common/SpeederLoader";

async function AuthenticatedWorkspaceLayout({ children }) {
  await connection();
  const { available, session } = await getWorkspaceAuthState();

  if (!available || !session?.user?.id) {
    return <DatabaseUnavailableState />;
  }

  let initialData = null;
  let initialError = null;

  try {
    initialData = await getBootstrapData(session.user.id, session.user);
  } catch (err) {
    console.error(
      "[StudyPlanner SSR Bootstrap Error]",
      formatSafeServerError(err, "getBootstrapData")
    );
    initialError =
      "Unable to load your workspace from the database right now. Please retry.";
  }

  return (
    <AppProvider initialData={initialData} initialError={initialError}>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}

export default function ProtectedAppLayout({ children }) {
  return (
    <Suspense
      fallback={
        <SpeederLoader fullScreen label="Preparing your workspace..." />
      }
    >
      <AuthenticatedWorkspaceLayout>{children}</AuthenticatedWorkspaceLayout>
    </Suspense>
  );
}
