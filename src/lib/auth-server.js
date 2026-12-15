import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isTrustedSessionCookiePresent } from "@/lib/security";
import { formatSafeServerError, jsonError } from "@/lib/server/api-helpers";
import { withTransientDbRetry } from "@/lib/server/study-service";

/**
 * Retrieves the verified Better Auth session from the server database and
 * distinguishes unauthenticated/expired sessions from transient DB failures.
 */
export async function getServerSessionResult(requestHeaders = null) {
  const hdrs = requestHeaders || (await headers());
  try {
    const session = await withTransientDbRetry(() =>
      auth.api.getSession({ headers: hdrs })
    );
    if (session?.user?.id) {
      return { status: "authenticated", session, error: null };
    }
    const cookieHeader = hdrs?.get?.("cookie") || "";
    const status = isTrustedSessionCookiePresent(cookieHeader)
      ? "expired"
      : "unauthenticated";
    return { status, session: null, error: null };
  } catch (error) {
    console.error(
      "[StudyPlanner Session Lookup Error]",
      formatSafeServerError(error, "getServerSession")
    );
    return { status: "unavailable", session: null, error };
  }
}

export async function getServerSession(requestHeaders = null) {
  const result = await getServerSessionResult(requestHeaders);
  return result.session;
}

export async function getWorkspaceAuthState() {
  const result = await getServerSessionResult();
  if (result.status === "unauthenticated") {
    redirect("/login");
  }
  if (result.status === "expired") {
    redirect("/login?expired=1");
  }
  if (result.status === "unavailable") {
    return { available: false, session: null };
  }
  return { available: true, session: result.session };
}

export async function requireServerSession(redirectTo = "/login") {
  const result = await getServerSessionResult();
  if (result.status === "unauthenticated" || result.status === "expired") {
    redirect(redirectTo);
  }
  return result.session;
}

export async function requireApiSession(request = null) {
  const hdrs = request?.headers || (await headers());
  const result = await getServerSessionResult(hdrs);

  if (result.status === "unavailable") {
    return {
      session: null,
      userId: null,
      unauthorizedResponse: jsonError(
        "Database is temporarily unavailable. Please try again in a moment.",
        503
      ),
    };
  }

  if (result.status !== "authenticated" || !result.session?.user?.id) {
    return {
      session: null,
      userId: null,
      unauthorizedResponse: jsonError("Authentication required.", 401),
    };
  }

  return {
    session: result.session,
    userId: result.session.user.id,
    unauthorizedResponse: null,
  };
}
