import { prisma } from "@/lib/db/prisma";
import { jsonError, jsonOk } from "@/lib/http/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return jsonOk({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[HealthCheck] Database check failed:", err);
    return jsonError(503, "DATABASE_UNAVAILABLE", "Database connection failed.");
  }
}
