import { prisma } from "@/lib/db/prisma";
import type {
  CanonicalAssessmentInput,
  FullAssessmentComputation,
} from "@/lib/domain/health-engine";
import {
  toFreeResultDto,
  toFullResultDto,
  type AssessmentResultDto,
} from "@/lib/domain/result-dto";
import { ApiError } from "@/lib/http/errors";
import { computeSessionIsStale } from "@/lib/services/session-service";
import type { StepKey } from "@/lib/validation/schemas";

export async function getSessionAssessmentResult(
  sessionId: string,
): Promise<AssessmentResultDto> {
  const session = await prisma.assessmentSession.findUnique({
    where: { id: sessionId },
    include: {
      stepResponses: true,
      latestAssessment: true,
    },
  });

  if (!session) {
    throw new ApiError(404, "SESSION_NOT_FOUND", "Assessment session not found.");
  }

  if (!session.latestAssessment) {
    throw new ApiError(
      404,
      "ASSESSMENT_NOT_SUBMITTED",
      "No submitted assessment snapshot exists for this session yet.",
    );
  }

  // Authoritative real-time subscription check against DB (never trusts client parameters)
  const now = new Date();
  const activeSubscription = await prisma.subscription.findFirst({
    where: {
      userId: session.userId,
      status: "ACTIVE",
      expiresAt: { gt: now },
    },
    orderBy: { expiresAt: "desc" },
  });

  const stepMap = new Map<StepKey, Record<string, unknown>>();
  for (const row of session.stepResponses) {
    stepMap.set(
      row.stepKey as StepKey,
      (row.payload ?? {}) as Record<string, unknown>,
    );
  }

  const isStale = computeSessionIsStale(stepMap, session.latestAssessment);
  const inputSnapshot = session.latestAssessment
    .inputSnapshot as unknown as CanonicalAssessmentInput;
  const computation = session.latestAssessment
    .resultPayload as unknown as FullAssessmentComputation;

  const ctx = {
    sessionId: session.id,
    assessmentId: session.latestAssessment.id,
    computedAt: session.latestAssessment.createdAt,
    isStale,
    goal: inputSnapshot.goal,
    workoutEnvironment: inputSnapshot.workoutEnvironment,
    sensitivities: inputSnapshot.sensitivities ?? [],
    computation,
  };

  if (activeSubscription) {
    return toFullResultDto(ctx, {
      id: activeSubscription.id,
      planCode: activeSubscription.planCode,
      status: activeSubscription.status,
      startedAt: activeSubscription.startedAt.toISOString(),
      expiresAt: activeSubscription.expiresAt.toISOString(),
    });
  }

  return toFreeResultDto(ctx);
}
