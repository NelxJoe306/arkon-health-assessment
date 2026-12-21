import { handleRouteError, jsonOk } from "@/lib/http/errors";
import { createAssessmentSession } from "@/lib/services/session-service";

export const dynamic = "force-dynamic";

const SESSION_COOKIE_NAME = "arkon_session_id";

export async function POST() {
  try {
    const created = await createAssessmentSession();
    const response = jsonOk(created, 201);

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: created.sessionId,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch (err) {
    return handleRouteError(err);
  }
}
