import "server-only";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

// Disable pipelined WebSocket connect so Node 22 native WebSocket connects cleanly to Neon
neonConfig.pipelineConnect = false;

const globalForPrisma = globalThis;

/**
 * Create a Prisma Client instance configured with the Neon serverless adapter
 * using the pooled runtime DATABASE_URL connection string.
 */
function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  const adapter = new PrismaNeon({ connectionString });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
