import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  computeHealthAssessment,
  computeInputHash,
  type CanonicalAssessmentInput,
  type FullAssessmentComputation,
} from "@/lib/domain/health-engine";
import { ApiError, formatZodError } from "@/lib/http/errors";
import {
  REQUIRED_CORE_STEPS,
  STEP_KEYS,
  activitySafetyStepSchema,
  parseAndNormalizeStepPayload,
  profileStepSchema,
  storedBodyMetricsSchema,
  validateCrossStepConsistency,
  type ActivitySafetyStepPayload,
  type ConfirmStepPayload,
  type NormalizedBodyMetrics,
  type ProfileStepPayload,
  type StepKey,
} from "@/lib/validation/schemas";

export interface StepResponseSnapshotDto {
  stepKey: StepKey;
  payload: Record<string, unknown>;
  version: number;
  clientSeq: number;
  updatedAt: string;
}

export interface SessionStateDto {
  sessionId: string;
  userId: string;
  status: "IN_PROGRESS" | "COMPLETED";
  currentStep: StepKey;
  latestAssessmentId: string | null;
  isStale: boolean;
  subscriptionStatus: "ACTIVE" | "NONE";
  activeSubscriptionExpiresAt: string | null;
  steps: Partial<Record<StepKey, Record<string, unknown>>>;
  stepVersions: Partial<Record<StepKey, number>>;
  stepDetails: Partial<Record<StepKey, StepResponseSnapshotDto>>;
  createdAt: string;
  updatedAt: string;
}

export interface PatchStepResultDto {
  sessionId: string;
  step: StepResponseSnapshotDto;
  ignoredStaleSeq: boolean;
}

export interface SubmitAssessmentResultDto {
  sessionId: string;
  assessmentId: string;
  algorithmVersion: string;
  inputHash: string;
  safetyStatus: "NORMAL" | "CAUTION";
  reusedExistingSnapshot: boolean;
  createdAt: string;
}

const TX_OPTIONS = {
  maxWait: 10000,
  timeout: 20000,
} as const;

const NEXT_STEP_MAP: Record<StepKey, StepKey> = {
  profile: "body_metrics",
  body_metrics: "activity_safety",
  activity_safety: "confirm",
  confirm: "confirm",
};

function formatStepRow(row: {
  stepKey: string;
  payload: Prisma.JsonValue;
  version: number;
  clientSeq: number;
  updatedAt: Date;
}): StepResponseSnapshotDto {
  return {
    stepKey: row.stepKey as StepKey,
    payload: (row.payload ?? {}) as Record<string, unknown>,
    version: row.version,
    clientSeq: row.clientSeq,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function extractCanonicalInputFromSteps(
  stepMap: Map<StepKey, Record<string, unknown>>,
): {
  missingSteps: StepKey[];
  canonicalInput?: CanonicalAssessmentInput;
  profile?: ProfileStepPayload;
  bodyMetrics?: NormalizedBodyMetrics;
  activitySafety?: ActivitySafetyStepPayload;
} {
  const missingSteps: StepKey[] = [];
  for (const key of REQUIRED_CORE_STEPS) {
    if (!stepMap.has(key)) {
      missingSteps.push(key);
    }
  }

  if (missingSteps.length > 0) {
    return { missingSteps };
  }

  const profileParsed = profileStepSchema.safeParse(stepMap.get("profile"));
  if (!profileParsed.success) {
    throw new ApiError(
      422,
      "INVALID_STEP_DATA",
      "Stored profile step data is invalid.",
      formatZodError(profileParsed.error),
    );
  }

  const bodyParsed = storedBodyMetricsSchema.safeParse(
    stepMap.get("body_metrics"),
  );
  if (!bodyParsed.success) {
    throw new ApiError(
      422,
      "INVALID_STEP_DATA",
      "Stored body_metrics step data is invalid.",
      formatZodError(bodyParsed.error),
    );
  }

  const activityParsed = activitySafetyStepSchema.safeParse(
    stepMap.get("activity_safety"),
  );
  if (!activityParsed.success) {
    throw new ApiError(
      422,
      "INVALID_STEP_DATA",
      "Stored activity_safety step data is invalid.",
      formatZodError(activityParsed.error),
    );
  }

  const profile = profileParsed.data;
  const bodyMetrics = bodyParsed.data;
  const activitySafety = activityParsed.data;

  const crossCheck = validateCrossStepConsistency(profile, bodyMetrics);
  if (!crossCheck.valid) {
    throw new ApiError(
      422,
      crossCheck.code ?? "CROSS_STEP_VALIDATION_ERROR",
      crossCheck.message ?? "Cross-step validation failed.",
    );
  }

  const canonicalInput: CanonicalAssessmentInput = {
    gender: profile.gender,
    goal: profile.goal,
    age: bodyMetrics.age,
    heightCm: bodyMetrics.heightCm,
    weightKg: bodyMetrics.weightKg,
    targetWeightKg: bodyMetrics.targetWeightKg,
    activityFrequency: activitySafety.activityFrequency,
    workoutEnvironment: activitySafety.workoutEnvironment,
    sensitivities: activitySafety.sensitivities,
  };

  return {
    missingSteps: [],
    canonicalInput,
    profile,
    bodyMetrics,
    activitySafety,
  };
}

export function computeSessionIsStale(
  stepMap: Map<StepKey, Record<string, unknown>>,
  latestAssessment: { inputHash: string } | null,
): boolean {
  if (!latestAssessment) {
    return false;
  }

  for (const key of REQUIRED_CORE_STEPS) {
    if (!stepMap.has(key)) {
      return true;
    }
  }

  try {
    const extracted = extractCanonicalInputFromSteps(stepMap);
    if (!extracted.canonicalInput) {
      return true;
    }
    const currentHash = computeInputHash(extracted.canonicalInput);
    return currentHash !== latestAssessment.inputHash;
  } catch {
    return true;
  }
}

export async function createAssessmentSession(): Promise<{
  sessionId: string;
  userId: string;
  status: "IN_PROGRESS";
  currentStep: StepKey;
  createdAt: string;
}> {
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {},
    });
    const session = await tx.assessmentSession.create({
      data: {
        userId: user.id,
        status: "IN_PROGRESS",
        currentStep: "profile",
      },
    });
    return session;
  }, TX_OPTIONS);

  return {
    sessionId: result.id,
    userId: result.userId,
    status: "IN_PROGRESS",
    currentStep: result.currentStep as StepKey,
    createdAt: result.createdAt.toISOString(),
  };
}

export async function getSessionState(
  sessionId: string,
): Promise<SessionStateDto> {
  const session = await prisma.assessmentSession.findUnique({
    where: { id: sessionId },
    include: {
      stepResponses: true,
      latestAssessment: {
        select: {
          id: true,
          inputHash: true,
        },
      },
    },
  });

  if (!session) {
    throw new ApiError(404, "SESSION_NOT_FOUND", "Assessment session not found.");
  }

  const now = new Date();
  const activeSub = await prisma.subscription.findFirst({
    where: {
      userId: session.userId,
      status: "ACTIVE",
      expiresAt: { gt: now },
    },
    orderBy: { expiresAt: "desc" },
  });

  const stepMap = new Map<StepKey, Record<string, unknown>>();
  const steps: Partial<Record<StepKey, Record<string, unknown>>> = {};
  const stepVersions: Partial<Record<StepKey, number>> = {};
  const stepDetails: Partial<Record<StepKey, StepResponseSnapshotDto>> = {};

  // Merge at most 4 step rows in memory
  for (const row of session.stepResponses) {
    const key = row.stepKey as StepKey;
    if (!STEP_KEYS.includes(key)) continue;
    const payload = (row.payload ?? {}) as Record<string, unknown>;
    stepMap.set(key, payload);
    steps[key] = payload;
    stepVersions[key] = row.version;
    stepDetails[key] = formatStepRow(row);
  }

  const isStale = computeSessionIsStale(stepMap, session.latestAssessment);

  return {
    sessionId: session.id,
    userId: session.userId,
    status: session.status,
    currentStep: session.currentStep as StepKey,
    latestAssessmentId: session.latestAssessmentId,
    isStale,
    subscriptionStatus: activeSub ? "ACTIVE" : "NONE",
    activeSubscriptionExpiresAt: activeSub
      ? activeSub.expiresAt.toISOString()
      : null,
    steps,
    stepVersions,
    stepDetails,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}

export async function upsertSessionStep(params: {
  sessionId: string;
  stepKey: StepKey;
  rawPayload: unknown;
  expectedVersion?: number;
  clientSeq?: number;
}): Promise<PatchStepResultDto> {
  const { sessionId, stepKey, rawPayload, expectedVersion, clientSeq } = params;

  const parsed = parseAndNormalizeStepPayload(stepKey, rawPayload);
  if (!parsed.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `Invalid payload for step '${stepKey}'.`,
      formatZodError(parsed.error),
    );
  }

  const normalizedPayload = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const siblingKey: StepKey | null =
      stepKey === "body_metrics"
        ? "profile"
        : stepKey === "profile"
          ? "body_metrics"
          : null;
    const keysToFetch: StepKey[] = siblingKey
      ? [stepKey, siblingKey]
      : [stepKey];

    const session = await tx.assessmentSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        userId: true,
        stepResponses: {
          where: {
            stepKey: { in: keysToFetch },
          },
        },
      },
    });

    if (!session) {
      throw new ApiError(
        404,
        "SESSION_NOT_FOUND",
        "Assessment session not found.",
      );
    }

    const siblingRow = siblingKey
      ? session.stepResponses.find((r) => r.stepKey === siblingKey) ?? null
      : null;

    // Cross-step guard when updating body_metrics or profile if the sibling step already exists
    if (siblingRow) {
      const profileData =
        stepKey === "profile"
          ? (normalizedPayload as unknown as ProfileStepPayload)
          : (siblingRow.payload as unknown as ProfileStepPayload);
      const bodyData =
        stepKey === "body_metrics"
          ? (normalizedPayload as unknown as NormalizedBodyMetrics)
          : (siblingRow.payload as unknown as NormalizedBodyMetrics);

      const crossCheck = validateCrossStepConsistency(profileData, bodyData);
      if (!crossCheck.valid) {
        throw new ApiError(
          422,
          crossCheck.code ?? "CROSS_STEP_VALIDATION_ERROR",
          crossCheck.message ?? "Cross-step validation failed.",
        );
      }
    }

    const existing =
      session.stepResponses.find((r) => r.stepKey === stepKey) ?? null;

    if (!existing) {
      if (expectedVersion !== undefined && expectedVersion !== 0) {
        throw new ApiError(
          409,
          "VERSION_CONFLICT",
          `Expected version ${expectedVersion} for step '${stepKey}', but step does not exist yet.`,
          {
            latestStep: null,
          },
        );
      }

      const newStepId = crypto.randomUUID();
      const payloadJson = JSON.stringify(normalizedPayload);
      const initialClientSeq = clientSeq ?? 0;

      // Avoid transaction abort on concurrent first-writes to the same (session_id, step_key)
      const inserted = await tx.$queryRaw<
        Array<{
          step_key: string;
          payload: Prisma.JsonValue;
          version: number;
          client_seq: number;
          updated_at: Date;
        }>
      >`
        INSERT INTO assessment_step_responses (
          id,
          session_id,
          step_key,
          payload,
          version,
          client_seq,
          created_at,
          updated_at
        )
        VALUES (
          ${newStepId}::uuid,
          ${sessionId}::uuid,
          ${stepKey}::"StepKey",
          ${payloadJson}::jsonb,
          1,
          ${initialClientSeq},
          NOW(),
          NOW()
        )
        ON CONFLICT (session_id, step_key) DO NOTHING
        RETURNING step_key, payload, version, client_seq, updated_at
      `;

      if (inserted.length === 0) {
        const latest = await tx.assessmentStepResponse.findUnique({
          where: {
            sessionId_stepKey: {
              sessionId,
              stepKey,
            },
          },
        });
        throw new ApiError(
          409,
          "VERSION_CONFLICT",
          `Concurrent creation detected on step '${stepKey}'.`,
          {
            latestStep: latest ? formatStepRow(latest) : null,
          },
        );
      }

      const createdRow = inserted[0];

      await tx.assessmentSession.update({
        where: { id: sessionId },
        data: {
          currentStep: NEXT_STEP_MAP[stepKey],
        },
      });

      return {
        step: formatStepRow({
          stepKey: createdRow.step_key,
          payload: createdRow.payload,
          version: createdRow.version,
          clientSeq: createdRow.client_seq,
          updatedAt: new Date(createdRow.updated_at),
        }),
        ignoredStaleSeq: false,
        userId: session.userId,
      };
    }

    // Stale packet guard via clientSeq
    if (clientSeq !== undefined && clientSeq < existing.clientSeq) {
      return {
        step: formatStepRow(existing),
        ignoredStaleSeq: true,
        userId: session.userId,
      };
    }

    // Optimistic locking check
    if (expectedVersion !== undefined && expectedVersion !== existing.version) {
      throw new ApiError(
        409,
        "VERSION_CONFLICT",
        `Version conflict on step '${stepKey}': expected ${expectedVersion}, current is ${existing.version}.`,
        {
          latestStep: formatStepRow(existing),
        },
      );
    }

    const nextClientSeq =
      clientSeq !== undefined
        ? Math.max(existing.clientSeq, clientSeq)
        : existing.clientSeq;

    const payloadJson = JSON.stringify(normalizedPayload);
    const updatedRows = await tx.$queryRaw<
      Array<{
        step_key: string;
        payload: Prisma.JsonValue;
        version: number;
        client_seq: number;
        updated_at: Date;
      }>
    >`
      UPDATE assessment_step_responses
      SET
        payload = ${payloadJson}::jsonb,
        version = version + 1,
        client_seq = ${nextClientSeq},
        updated_at = NOW()
      WHERE id = ${existing.id}::uuid AND version = ${existing.version}
      RETURNING step_key, payload, version, client_seq, updated_at
    `;

    if (updatedRows.length === 0) {
      const latest = await tx.assessmentStepResponse.findUnique({
        where: {
          sessionId_stepKey: {
            sessionId,
            stepKey,
          },
        },
      });
      throw new ApiError(
        409,
        "VERSION_CONFLICT",
        `Concurrent modification detected on step '${stepKey}'.`,
        {
          latestStep: latest ? formatStepRow(latest) : null,
        },
      );
    }

    const updatedRow = updatedRows[0];

    await tx.assessmentSession.update({
      where: { id: sessionId },
      data: {
        currentStep: NEXT_STEP_MAP[stepKey],
      },
    });

    return {
      step: formatStepRow({
        stepKey: updatedRow.step_key,
        payload: updatedRow.payload,
        version: updatedRow.version,
        clientSeq: updatedRow.client_seq,
        updatedAt: new Date(updatedRow.updated_at),
      }),
      ignoredStaleSeq: false,
      userId: session.userId,
    };
  }, TX_OPTIONS);

  // Best-effort sync of optional email from confirm step onto users table
  if (stepKey === "confirm" && !result.ignoredStaleSeq) {
    const confirmPayload = normalizedPayload as ConfirmStepPayload;
    if (confirmPayload.email) {
      try {
        await prisma.user.update({
          where: { id: result.userId },
          data: { email: confirmPayload.email },
        });
      } catch {
        // Ignore unique email collision on anonymous demo sessions
      }
    }
  }

  return {
    sessionId,
    step: result.step,
    ignoredStaleSeq: result.ignoredStaleSeq,
  };
}

export async function deleteSessionStep(
  sessionId: string,
  stepKey: StepKey,
): Promise<{
  sessionId: string;
  stepKey: StepKey;
  deleted: boolean;
}> {
  const session = await prisma.assessmentSession.findUnique({
    where: { id: sessionId },
    select: { id: true },
  });

  if (!session) {
    throw new ApiError(404, "SESSION_NOT_FOUND", "Assessment session not found.");
  }

  const deleted = await prisma.$transaction(async (tx) => {
    const res = await tx.assessmentStepResponse.deleteMany({
      where: {
        sessionId,
        stepKey,
      },
    });

    await tx.assessmentSession.update({
      where: { id: sessionId },
      data: {
        currentStep: stepKey,
      },
    });

    return res.count > 0;
  }, TX_OPTIONS);

  return {
    sessionId,
    stepKey,
    deleted,
  };
}

export async function submitSessionAssessment(
  sessionId: string,
): Promise<{ httpStatus: 200 | 201; data: SubmitAssessmentResultDto }> {
  return prisma.$transaction(async (tx) => {
    // Serialize concurrent submissions for the same session to prevent duplicate snapshots
    await tx.$queryRaw`
      SELECT id FROM assessment_sessions WHERE id = ${sessionId}::uuid FOR UPDATE
    `;

    const session = await tx.assessmentSession.findUnique({
      where: { id: sessionId },
      include: {
        stepResponses: true,
        latestAssessment: true,
      },
    });

    if (!session) {
      throw new ApiError(
        404,
        "SESSION_NOT_FOUND",
        "Assessment session not found.",
      );
    }

    const stepMap = new Map<StepKey, Record<string, unknown>>();
    for (const row of session.stepResponses) {
      stepMap.set(
        row.stepKey as StepKey,
        (row.payload ?? {}) as Record<string, unknown>,
      );
    }

    const extracted = extractCanonicalInputFromSteps(stepMap);
    if (extracted.missingSteps.length > 0 || !extracted.canonicalInput) {
      throw new ApiError(
        422,
        "MISSING_REQUIRED_STEPS",
        "Cannot submit assessment because required steps are incomplete.",
        {
          missingSteps: extracted.missingSteps,
        },
      );
    }

    const canonicalInput = extracted.canonicalInput;
    const inputHash = computeInputHash(canonicalInput);

    // Idempotent hit on latest snapshot
    if (
      session.latestAssessment &&
      session.latestAssessment.inputHash === inputHash
    ) {
      if (session.status !== "COMPLETED") {
        await tx.assessmentSession.update({
          where: { id: sessionId },
          data: { status: "COMPLETED" },
        });
      }

      return {
        httpStatus: 200 as const,
        data: {
          sessionId: session.id,
          assessmentId: session.latestAssessment.id,
          algorithmVersion: session.latestAssessment.algorithmVersion,
          inputHash: session.latestAssessment.inputHash,
          safetyStatus: session.latestAssessment.safetyStatus,
          reusedExistingSnapshot: true,
          createdAt: session.latestAssessment.createdAt.toISOString(),
        },
      };
    }

    const computation: FullAssessmentComputation =
      computeHealthAssessment(canonicalInput);

    const createdAssessment = await tx.healthAssessment.create({
      data: {
        sessionId: session.id,
        algorithmVersion: computation.algorithmVersion,
        inputHash: computation.inputHash,
        safetyStatus: computation.safetyStatus,
        inputSnapshot: canonicalInput as unknown as Prisma.InputJsonValue,
        resultPayload: computation as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.assessmentSession.update({
      where: { id: session.id },
      data: {
        status: "COMPLETED",
        latestAssessmentId: createdAssessment.id,
      },
    });

    return {
      httpStatus: 201 as const,
      data: {
        sessionId: session.id,
        assessmentId: createdAssessment.id,
        algorithmVersion: createdAssessment.algorithmVersion,
        inputHash: createdAssessment.inputHash,
        safetyStatus: createdAssessment.safetyStatus,
        reusedExistingSnapshot: false,
        createdAt: createdAssessment.createdAt.toISOString(),
      },
    };
  }, TX_OPTIONS);
}
