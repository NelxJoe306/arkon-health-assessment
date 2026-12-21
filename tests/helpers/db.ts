import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const resolvedDbUrl =
  process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";

if (resolvedDbUrl && !process.env.DATABASE_URL) {
  process.env.DATABASE_URL = resolvedDbUrl;
}

export interface DbTestContext {
  available: boolean;
  reason?: string;
}

let cachedContext: DbTestContext | null = null;
let sharedPrisma: PrismaClient | null = null;

export function getTestPrisma(): PrismaClient {
  if (!sharedPrisma) {
    sharedPrisma = new PrismaClient({
      datasources: resolvedDbUrl
        ? { db: { url: resolvedDbUrl } }
        : undefined,
    });
  }
  return sharedPrisma;
}

/**
 * Checks whether a real PostgreSQL database is reachable.
 * - Locally without DB: returns { available: false } so integration/E2E tests can gracefully skip with a clear log.
 * - In CI (process.env.CI === "true"): throws immediately so DB misconfiguration never silently skips tests.
 */
export async function checkDatabaseAvailability(): Promise<DbTestContext> {
  if (cachedContext) {
    return cachedContext;
  }

  const isCi = process.env.CI === "true";

  if (!resolvedDbUrl) {
    const reason =
      "Neither TEST_DATABASE_URL nor DATABASE_URL is configured for PostgreSQL tests.";
    if (isCi) {
      throw new Error(`[CI DB Required] ${reason}`);
    }
    console.warn(`[tests/helpers/db] Skipping DB tests locally: ${reason}`);
    cachedContext = { available: false, reason };
    return cachedContext;
  }

  try {
    const client = getTestPrisma();
    await client.$queryRaw`SELECT 1`;
    cachedContext = { available: true };
    return cachedContext;
  } catch (err) {
    const reason = `Failed to connect to PostgreSQL: ${
      err instanceof Error ? err.message : String(err)
    }`;
    if (isCi) {
      throw new Error(`[CI DB Required] ${reason}`);
    }
    console.warn(`[tests/helpers/db] Skipping DB tests locally: ${reason}`);
    cachedContext = { available: false, reason };
    return cachedContext;
  }
}

export async function cleanupTestUsers(userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  const client = getTestPrisma();
  await client.user.deleteMany({
    where: {
      id: { in: userIds },
    },
  });
}

export async function disconnectTestDb(): Promise<void> {
  if (sharedPrisma) {
    await sharedPrisma.$disconnect();
    sharedPrisma = null;
  }
}
