import { Navbar } from "@/components/Navbar";
import { ResultDashboard } from "@/components/ResultDashboard";

export const dynamic = "force-dynamic";

export default async function ResultPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  return (
    <div className="min-h-screen bg-[#F9F4F2]">
      <Navbar activePath="result" />
      <ResultDashboard sessionId={sessionId} />
    </div>
  );
}
