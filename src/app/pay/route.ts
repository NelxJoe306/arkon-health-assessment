import { handlePayPost } from "@/lib/http/pay-handler";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handlePayPost(request);
}
