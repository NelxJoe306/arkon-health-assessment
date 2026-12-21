import "dotenv/config";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  computeHealthAssessment,
  type CanonicalAssessmentInput,
} from "../src/lib/domain/health-engine";
import { PLAN_CATALOG } from "../src/lib/domain/plans";

export const PAID_DEMO_USER_ID = "11111111-1111-4111-8111-000000000001";
export const PAID_DEMO_SESSION_ID = "11111111-1111-4111-8111-111111111111";
export const PAID_DEMO_ASSESSMENT_ID = "11111111-1111-4111-8111-222222222221";
export const PAID_DEMO_SUBSCRIPTION_ID = "11111111-1111-4111-8111-333333333331";
export const PAID_DEMO_PAYMENT_EVENT_ID = "11111111-1111-4111-8111-444444444441";

export const FREE_DEMO_USER_ID = "22222222-2222-4222-8222-000000000002";
export const FREE_DEMO_SESSION_ID = "22222222-2222-4222-8222-222222222222";
export const FREE_DEMO_ASSESSMENT_ID = "22222222-2222-4222-8222-333333333332";

const NEVER_EXPIRES_AT = new Date("2099-12-31T23:59:59.000Z");

const prisma = new PrismaClient();

async function seedDemoSession(params: {
  userId: string;
  email: string;
  sessionId: string;
  assessmentId: string;
  input: CanonicalAssessmentInput;
  withActiveSubscription?: boolean;
}) {
  const { userId, email, sessionId, assessmentId, input, withActiveSubscription } =
    params;

  await prisma.user.upsert({
    where: { id: userId },
    update: { email },
    create: {
      id: userId,
      email,
    },
  });

  await prisma.assessmentSession.upsert({
    where: { id: sessionId },
    update: {
      userId,
      status: "COMPLETED",
      currentStep: "confirm",
    },
    create: {
      id: sessionId,
      userId,
      status: "COMPLETED",
      currentStep: "confirm",
    },
  });

  const stepPayloads: Array<{
    stepKey: "profile" | "body_metrics" | "activity_safety" | "confirm";
    payload: Record<string, unknown>;
  }> = [
    {
      stepKey: "profile",
      payload: {
        gender: input.gender,
        goal: input.goal,
      },
    },
    {
      stepKey: "body_metrics",
      payload: {
        unitSystem: "metric",
        age: input.age,
        heightCm: input.heightCm,
        weightKg: input.weightKg,
        targetWeightKg: input.targetWeightKg,
      },
    },
    {
      stepKey: "activity_safety",
      payload: {
        activityFrequency: input.activityFrequency,
        workoutEnvironment: input.workoutEnvironment,
        sensitivities: input.sensitivities,
      },
    },
    {
      stepKey: "confirm",
      payload: {
        email,
        acceptedTerms: true,
      },
    },
  ];

  for (const step of stepPayloads) {
    await prisma.assessmentStepResponse.upsert({
      where: {
        sessionId_stepKey: {
          sessionId,
          stepKey: step.stepKey,
        },
      },
      update: {
        payload: step.payload as Prisma.InputJsonValue,
      },
      create: {
        sessionId,
        stepKey: step.stepKey,
        payload: step.payload as Prisma.InputJsonValue,
        version: 1,
        clientSeq: 1,
      },
    });
  }

  const computation = computeHealthAssessment(input);

  await prisma.healthAssessment.upsert({
    where: { id: assessmentId },
    update: {
      algorithmVersion: computation.algorithmVersion,
      inputHash: computation.inputHash,
      safetyStatus: computation.safetyStatus,
      inputSnapshot: input as unknown as Prisma.InputJsonValue,
      resultPayload: computation as unknown as Prisma.InputJsonValue,
    },
    create: {
      id: assessmentId,
      sessionId,
      algorithmVersion: computation.algorithmVersion,
      inputHash: computation.inputHash,
      safetyStatus: computation.safetyStatus,
      inputSnapshot: input as unknown as Prisma.InputJsonValue,
      resultPayload: computation as unknown as Prisma.InputJsonValue,
    },
  });

  await prisma.assessmentSession.update({
    where: { id: sessionId },
    data: {
      latestAssessmentId: assessmentId,
      status: "COMPLETED",
    },
  });

  if (withActiveSubscription) {
    const plan = PLAN_CATALOG.monthly_4w;
    await prisma.subscription.upsert({
      where: { id: PAID_DEMO_SUBSCRIPTION_ID },
      update: {
        planCode: "monthly_4w",
        status: "ACTIVE",
        expiresAt: NEVER_EXPIRES_AT,
      },
      create: {
        id: PAID_DEMO_SUBSCRIPTION_ID,
        userId,
        planCode: "monthly_4w",
        status: "ACTIVE",
        startedAt: new Date("2026-01-01T00:00:00.000Z"),
        expiresAt: NEVER_EXPIRES_AT,
      },
    });

    await prisma.paymentEvent.upsert({
      where: { idempotencyKey: "seed:paid-demo-wechat-v1" },
      update: {
        subscriptionId: PAID_DEMO_SUBSCRIPTION_ID,
        paymentMethod: "wechat",
        planCode: "monthly_4w",
        amountCents: plan.amountCents,
        currency: plan.currency,
        status: "SUCCEEDED",
      },
      create: {
        id: PAID_DEMO_PAYMENT_EVENT_ID,
        sessionId,
        subscriptionId: PAID_DEMO_SUBSCRIPTION_ID,
        idempotencyKey: "seed:paid-demo-wechat-v1",
        paymentMethod: "wechat",
        planCode: "monthly_4w",
        amountCents: plan.amountCents,
        currency: plan.currency,
        status: "SUCCEEDED",
      },
    });
  }
}

async function main() {
  await seedDemoSession({
    userId: PAID_DEMO_USER_ID,
    email: "paid.demo@arkon.health",
    sessionId: PAID_DEMO_SESSION_ID,
    assessmentId: PAID_DEMO_ASSESSMENT_ID,
    input: {
      gender: "female",
      goal: "lose_weight",
      age: 29,
      heightCm: 165,
      weightKg: 66,
      targetWeightKg: 58,
      activityFrequency: "light_1_2",
      workoutEnvironment: "home",
      sensitivities: ["knee"],
    },
    withActiveSubscription: true,
  });

  await seedDemoSession({
    userId: FREE_DEMO_USER_ID,
    email: "free.demo@arkon.health",
    sessionId: FREE_DEMO_SESSION_ID,
    assessmentId: FREE_DEMO_ASSESSMENT_ID,
    input: {
      gender: "male",
      goal: "lose_weight",
      age: 32,
      heightCm: 178,
      weightKg: 84,
      targetWeightKg: 75,
      activityFrequency: "moderate_3_4",
      workoutEnvironment: "gym",
      sensitivities: ["lower_back"],
    },
    withActiveSubscription: false,
  });

  console.log(
    `Seeded demo sessions: PAID=${PAID_DEMO_SESSION_ID}, FREE=${FREE_DEMO_SESSION_ID}`,
  );
}

main()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
