import { ApiError, handleRouteError, jsonOk } from "@/lib/http/errors";
import { assertSessionAccess } from "@/lib/http/session-access";
import { submitSessionAssessment } from "@/lib/services/session-service";
import { uuidSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function POST(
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

    const { httpStatus, data } = await submitSessionAssessment(parsedId.data);
    return jsonOk(data, httpStatus);
  } catch (err) {
    return handleRouteError(err);
  }
}
