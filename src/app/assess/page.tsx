import { cookies } from "next/headers";
import { AssessmentWizard } from "@/components/AssessmentWizard";
import { Navbar } from "@/components/Navbar";

export const dynamic = "force-dynamic";

const SESSION_COOKIE_NAME = "arkon_session_id";

export default async function AssessPage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string; fresh?: string }>;
}) {
  const [resolvedSearchParams, cookieStore] = await Promise.all([
    searchParams,
    cookies(),
  ]);

  const isFresh = resolvedSearchParams.fresh === "1";
  const querySessionId = resolvedSearchParams.sessionId;
  const cookieSessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const initialSessionId = isFresh
    ? undefined
    : querySessionId || cookieSessionId || undefined;

  return (
    <div className="min-h-screen bg-[#F9F4F2]">
      <Navbar activePath="assess" />
      <AssessmentWizard
        key={isFresh ? "fresh" : (initialSessionId ?? "new")}
        initialSessionId={initialSessionId}
      />
    </div>
  );
}
