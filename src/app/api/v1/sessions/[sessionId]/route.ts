import { ApiError, handleRouteError, jsonOk } from "@/lib/http/errors";
import { assertSessionAccess } from "@/lib/http/session-access";
import { getSessionState } from "@/lib/services/session-service";
import { uuidSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  try {
    const { sessionId } = await context.params;
    const parsedId = uuidSchema.safeParse(sessionId);
    if (!parsedId.success) {
      throw new ApiError(400, "INVALID_SESSION_ID", "Invalid sessionId format.");
    }

    assertSessionAccess(parsedId.data, request);

    const state = await getSessionState(parsedId.data);
    return jsonOk(state, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
