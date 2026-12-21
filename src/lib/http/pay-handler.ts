import {
  ApiError,
  formatZodError,
  handleRouteError,
  jsonOk,
} from "@/lib/http/errors";
import {
  processSimulatedPayment,
  verifyPaymentSignatureIfRequired,
} from "@/lib/services/payment-service";
import { payRequestSchema } from "@/lib/validation/schemas";

export async function handlePayPost(request: Request) {
  try {
    let rawBody: string;
    try {
      rawBody = await request.text();
    } catch {
      throw new ApiError(400, "INVALID_BODY", "Unable to read request body.");
    }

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

    const { httpStatus, data } = await processSimulatedPayment(parsed.data);
    return jsonOk(data, httpStatus);
  } catch (err) {
    return handleRouteError(err);
  }
}
