import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { PLAN_CATALOG } from "@/lib/domain/plans";
import type { SubscriptionSummaryDto } from "@/lib/domain/result-dto";
import { ApiError } from "@/lib/http/errors";
import type { PaymentMethod, PayRequest, PlanCode } from "@/lib/validation/schemas";

export interface PaymentEventDto {
  id: string;
  sessionId: string;
  subscriptionId: string | null;
  idempotencyKey: string;
  paymentMethod: PaymentMethod;
  planCode: PlanCode;
  amountCents: number;
  currency: string;
  status: "SUCCEEDED" | "FAILED";
  createdAt: string;
}

export interface PayResponseDto {
  idempotentReplay: boolean;
  paymentMethod: PaymentMethod;
  paymentEvent: PaymentEventDto | null;
  subscription: SubscriptionSummaryDto;
}

export function verifyPaymentSignatureIfRequired(
  rawBody: string,
  signatureHeader: string | null,
): void {
  if (process.env.REQUIRE_PAYMENT_SIGNATURE !== "true") {
    return;
  }

  const secret = process.env.MOCK_PAYMENT_SECRET?.trim();
  if (!secret) {
    throw new ApiError(
      500,
      "PAYMENT_SIGNATURE_MISCONFIGURED",
      "Payment signature verification is enabled but MOCK_PAYMENT_SECRET is empty or not set.",
    );
  }

  if (!signatureHeader) {
    throw new ApiError(
      401,
      "MISSING_PAYMENT_SIGNATURE",
      "Missing x-mock-signature header.",
    );
  }

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const provided = signatureHeader.trim().toLowerCase();
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    throw new ApiError(
      401,
      "INVALID_PAYMENT_SIGNATURE",
      "Invalid x-mock-signature header.",
    );
  }
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

function formatSubscription(sub: {
  id: string;
  planCode: string;
  status: string;
  startedAt: Date;
  expiresAt: Date;
}): SubscriptionSummaryDto {
  return {
    id: sub.id,
    planCode: sub.planCode as PlanCode,
    status: sub.status as SubscriptionSummaryDto["status"],
    startedAt: sub.startedAt.toISOString(),
    expiresAt: sub.expiresAt.toISOString(),
  };
}

function formatPaymentEvent(ev: {
  id: string;
  sessionId: string;
  subscriptionId: string | null;
  idempotencyKey: string;
  paymentMethod: string;
  planCode: string;
  amountCents: number;
  currency: string;
  status: string;
  createdAt: Date;
}): PaymentEventDto {
  return {
    id: ev.id,
    sessionId: ev.sessionId,
    subscriptionId: ev.subscriptionId,
    idempotencyKey: ev.idempotencyKey,
    paymentMethod: ev.paymentMethod as PaymentMethod,
    planCode: ev.planCode as PlanCode,
    amountCents: ev.amountCents,
    currency: ev.currency,
    status: ev.status as PaymentEventDto["status"],
    createdAt: ev.createdAt.toISOString(),
  };
}

export async function processSimulatedPayment(
  input: PayRequest,
): Promise<{ httpStatus: 200 | 201; data: PayResponseDto }> {
  const plan = PLAN_CATALOG[input.planCode];

  return prisma.$transaction(async (tx) => {
    const session = await tx.assessmentSession.findUnique({
      where: { id: input.sessionId },
      select: { id: true, userId: true },
    });

    if (!session) {
      throw new ApiError(
        404,
        "SESSION_NOT_FOUND",
        "Assessment session not found.",
      );
    }

    // Serialize concurrent payment mutations for the same user
    await tx.$queryRaw`
      SELECT id FROM users WHERE id = ${session.userId}::uuid FOR UPDATE
    `;

    const now = new Date();
    const existingActiveSub = await tx.subscription.findFirst({
      where: {
        userId: session.userId,
        status: "ACTIVE",
      },
      orderBy: { expiresAt: "desc" },
    });

    // When no idempotencyKey is provided and user already has an unexpired ACTIVE subscription,
    // short-circuit idempotently with 200.
    if (
      !input.idempotencyKey &&
      existingActiveSub &&
      existingActiveSub.expiresAt > now
    ) {
      const latestEvent = await tx.paymentEvent.findFirst({
        where: { sessionId: session.id },
        orderBy: { createdAt: "desc" },
      });

      return {
        httpStatus: 200 as const,
        data: {
          idempotentReplay: true,
          paymentMethod:
            (latestEvent?.paymentMethod as PaymentMethod | undefined) ??
            input.paymentMethod,
          paymentEvent: latestEvent ? formatPaymentEvent(latestEvent) : null,
          subscription: formatSubscription(existingActiveSub),
        },
      };
    }

    const effectiveIdempotencyKey =
      input.idempotencyKey ?? `auto:${session.id}:${crypto.randomUUID()}`;
    const newEventId = crypto.randomUUID();

    // Idempotent insert without throwing UniqueViolation inside the transaction
    const inserted = await tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO payment_events (
        id,
        session_id,
        subscription_id,
        idempotency_key,
        payment_method,
        plan_code,
        amount_cents,
        currency,
        status,
        created_at
      )
      VALUES (
        ${newEventId}::uuid,
        ${session.id}::uuid,
        NULL,
        ${effectiveIdempotencyKey},
        ${input.paymentMethod}::"PaymentMethod",
        ${input.planCode}::"PlanCode",
        ${plan.amountCents},
        ${plan.currency},
        'SUCCEEDED'::"PaymentEventStatus",
        NOW()
      )
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING id
    `;

    if (inserted.length === 0) {
      // Idempotency key already processed
      const existingEvent = await tx.paymentEvent.findUnique({
        where: { idempotencyKey: effectiveIdempotencyKey },
      });

      if (existingEvent && existingEvent.sessionId !== input.sessionId) {
        throw new ApiError(
          409,
          "IDEMPOTENCY_KEY_CONFLICT",
          "Idempotency key has already been used by another session.",
        );
      }

      const subscriptionForReplay = existingEvent?.subscriptionId
        ? await tx.subscription.findUnique({
            where: { id: existingEvent.subscriptionId },
          })
        : existingActiveSub;

      if (!subscriptionForReplay) {
        throw new ApiError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Idempotency key already exists without an associated subscription.",
        );
      }

      return {
        httpStatus: 200 as const,
        data: {
          idempotentReplay: true,
          paymentMethod:
            (existingEvent?.paymentMethod as PaymentMethod | undefined) ??
            input.paymentMethod,
          paymentEvent: existingEvent ? formatPaymentEvent(existingEvent) : null,
          subscription: formatSubscription(subscriptionForReplay),
        },
      };
    }

    // Manage subscriptions lifecycle respecting PG partial unique index uniq_active_sub_per_user
    let activeSub;
    if (existingActiveSub && existingActiveSub.expiresAt <= now) {
      await tx.subscription.update({
        where: { id: existingActiveSub.id },
        data: { status: "EXPIRED" },
      });

      activeSub = await tx.subscription.create({
        data: {
          userId: session.userId,
          planCode: input.planCode,
          status: "ACTIVE",
          startedAt: now,
          expiresAt: addDays(now, plan.durationDays),
        },
      });
    } else if (existingActiveSub && existingActiveSub.expiresAt > now) {
      activeSub = await tx.subscription.update({
        where: { id: existingActiveSub.id },
        data: {
          planCode: input.planCode,
          expiresAt: addDays(existingActiveSub.expiresAt, plan.durationDays),
        },
      });
    } else {
      activeSub = await tx.subscription.create({
        data: {
          userId: session.userId,
          planCode: input.planCode,
          status: "ACTIVE",
          startedAt: now,
          expiresAt: addDays(now, plan.durationDays),
        },
      });
    }

    const updatedEvent = await tx.paymentEvent.update({
      where: { id: newEventId },
      data: {
        subscriptionId: activeSub.id,
      },
    });

    return {
      httpStatus: 201 as const,
      data: {
        idempotentReplay: false,
        paymentMethod: updatedEvent.paymentMethod as PaymentMethod,
        paymentEvent: formatPaymentEvent(updatedEvent),
        subscription: formatSubscription(activeSub),
      },
    };
  }, { maxWait: 10000, timeout: 20000 });
}
