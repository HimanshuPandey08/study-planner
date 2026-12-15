import "server-only";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

// Preserve Node 22 WebSocket stability for interactive transactions while routing
// stateless single queries through Neon HTTP fetch to eliminate idle WS drops.
neonConfig.pipelineConnect = false;
neonConfig.poolQueryViaFetch = true;

const globalForPrisma = globalThis;

function logPoolEvent(scope, err) {
  const safeMsg = String(err?.message || "Unknown pool error").replace(
    /postgres(?:ql)?:\/\/[^\s"']+/gi,
    "[REDACTED_CONNECTION_URL]"
  );
  console.warn(`[StudyPlanner ${scope}]`, {
    name: err?.name || "Error",
    code: err?.code,
    message: safeMsg,
  });
}

/**
 * Create a Prisma Client instance configured with the Neon serverless adapter
 * using the pooled runtime DATABASE_URL connection string.
 */
function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  const adapter = new PrismaNeon(
    {
      connectionString,
      max: 5,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 15000,
      allowExitOnIdle: true,
    },
    {
      onPoolError: (err) => logPoolEvent("NeonPoolError", err),
      onConnectionError: (err) => logPoolEvent("NeonConnError", err),
    }
  );

  return new PrismaClient({ adapter });
}

export const prisma =
  globalForPrisma.__studyPlannerPrisma ?? createPrismaClient();

if (!globalForPrisma.__studyPlannerPrisma) {
  globalForPrisma.__studyPlannerPrisma = prisma;
}

export default prisma;
