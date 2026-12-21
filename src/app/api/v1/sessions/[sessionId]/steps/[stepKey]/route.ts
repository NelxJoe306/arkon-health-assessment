import {
  ApiError,
  formatZodError,
  handleRouteError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http/errors";
import { assertSessionAccess } from "@/lib/http/session-access";
import {
  deleteSessionStep,
  upsertSessionStep,
} from "@/lib/services/session-service";
import {
  patchStepRequestSchema,
  stepKeySchema,
  uuidSchema,
} from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sessionId: string; stepKey: string }> },
) {
  try {
    const { sessionId, stepKey } = await context.params;

    const parsedId = uuidSchema.safeParse(sessionId);
    if (!parsedId.success) {
      throw new ApiError(400, "INVALID_SESSION_ID", "Invalid sessionId format.");
    }

    assertSessionAccess(parsedId.data, request);

    const parsedStepKey = stepKeySchema.safeParse(stepKey);
    if (!parsedStepKey.success) {
      throw new ApiError(
        400,
        "INVALID_STEP_KEY",
        `Unsupported stepKey '${stepKey}'.`,
      );
    }

    const rawBody = await parseJsonBody(request);
    const parsedBody = patchStepRequestSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Invalid step patch request envelope.",
        formatZodError(parsedBody.error),
      );
    }

    const result = await upsertSessionStep({
      sessionId: parsedId.data,
      stepKey: parsedStepKey.data,
      rawPayload: parsedBody.data.payload,
      expectedVersion: parsedBody.data.expectedVersion,
      clientSeq: parsedBody.data.clientSeq,
    });

    return jsonOk(result, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ sessionId: string; stepKey: string }> },
) {
  try {
    const { sessionId, stepKey } = await context.params;

    const parsedId = uuidSchema.safeParse(sessionId);
    if (!parsedId.success) {
      throw new ApiError(400, "INVALID_SESSION_ID", "Invalid sessionId format.");
    }

    assertSessionAccess(parsedId.data, request);

    const parsedStepKey = stepKeySchema.safeParse(stepKey);
    if (!parsedStepKey.success) {
      throw new ApiError(
        400,
        "INVALID_STEP_KEY",
        `Unsupported stepKey '${stepKey}'.`,
      );
    }

    const result = await deleteSessionStep(parsedId.data, parsedStepKey.data);
    return jsonOk(result, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
