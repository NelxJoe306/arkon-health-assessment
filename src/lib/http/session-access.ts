import { ApiError } from "@/lib/http/errors";

export const SESSION_COOKIE_NAME = "arkon_session_id";

export const DEMO_SESSION_IDS = new Set<string>([
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
]);

function extractCookieValue(
  cookieHeader: string | null,
  cookieName: string,
): string | null {
  if (!cookieHeader) {
    return null;
  }

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key === cookieName) {
      const rawVal = pair.slice(eqIndex + 1).trim();
      if (!rawVal) return null;
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return null;
}

/**
 * Prevents cross-session IDOR when a browser cookie is present, while allowing
 * stateless cURL / Postman API calls (no cookie) and whitelisted demo sessions.
 */
export function assertSessionAccess(sessionId: string, request: Request): void {
  const cookieSessionId = extractCookieValue(
    request.headers.get("cookie"),
    SESSION_COOKIE_NAME,
  );

  if (!cookieSessionId) {
    return;
  }

  if (cookieSessionId === sessionId) {
    return;
  }

  if (DEMO_SESSION_IDS.has(sessionId)) {
    return;
  }

  throw new ApiError(
    403,
    "SESSION_FORBIDDEN",
    "You do not have permission to access this assessment session.",
  );
}
