import {
  ApiError,
  assertJsonContentTypeIfNonEmpty,
  formatZodError,
  handleRouteError,
  jsonOk,
  readLimitedBodyText,
} from "@/lib/http/errors";
import { assertSessionAccess } from "@/lib/http/session-access";
import {
  processSimulatedPayment,
  verifyPaymentSignatureIfRequired,
} from "@/lib/services/payment-service";
import { payRequestSchema } from "@/lib/validation/schemas";

export async function handlePayPost(request: Request) {
  try {
    const rawBody = await readLimitedBodyText(request);
    assertJsonContentTypeIfNonEmpty(request, rawBody);

    verifyPaymentSignatureIfRequired(
      rawBody,
      request.headers.get("x-mock-signature"),
    );

    let parsedJson: unknown;
    try {
      parsedJson = rawBody.trim() ? JSON.parse(rawBody) : {};
    } catch {
      throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON.");
    }

    const parsed = payRequestSchema.safeParse(parsedJson);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Invalid payment request payload.",
        formatZodError(parsed.error),
      );
    }

    assertSessionAccess(parsed.data.sessionId, request);

    const { httpStatus, data } = await processSimulatedPayment(parsed.data);
    return jsonOk(data, httpStatus);
  } catch (err) {
    return handleRouteError(err);
  }
}
