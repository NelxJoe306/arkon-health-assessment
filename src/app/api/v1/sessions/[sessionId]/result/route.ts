import { ApiError, handleRouteError, jsonOk } from "@/lib/http/errors";
import { getSessionAssessmentResult } from "@/lib/services/result-service";
import { uuidSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  try {
    const { sessionId } = await context.params;
    const parsedId = uuidSchema.safeParse(sessionId);
    if (!parsedId.success) {
      throw new ApiError(400, "INVALID_SESSION_ID", "Invalid sessionId format.");
    }

    const dto = await getSessionAssessmentResult(parsedId.data);
    const response = jsonOk(dto, 200);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (err) {
    return handleRouteError(err);
  }
}
