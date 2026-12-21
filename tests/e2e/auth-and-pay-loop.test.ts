import crypto from "node:crypto";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import {
  checkDatabaseAvailability,
  cleanupTestUsers,
  disconnectTestDb,
  getTestPrisma,
} from "../helpers/db";
import { POST as createSessionRoute } from "@/app/api/v1/sessions/route";
import { PATCH as patchStepRoute } from "@/app/api/v1/sessions/[sessionId]/steps/[stepKey]/route";
import { POST as submitSessionRoute } from "@/app/api/v1/sessions/[sessionId]/submit/route";
import { GET as getResultRoute } from "@/app/api/v1/sessions/[sessionId]/result/route";
import { POST as payRoute } from "@/app/pay/route";

const db = await checkDatabaseAvailability();
const createdUserIds: string[] = [];

const originalRequireSig = process.env.REQUIRE_PAYMENT_SIGNATURE;
const originalSecret = process.env.MOCK_PAYMENT_SECRET;

async function createSubmittedSession() {
  const createRes = await createSessionRoute();
  expect(createRes.status).toBe(201);
  const { sessionId, userId } = (await createRes.json()) as {
    sessionId: string;
    userId: string;
  };
  createdUserIds.push(userId);

  const steps: Array<[string, Record<string, unknown>]> = [
    ["profile", { gender: "female", goal: "lose_weight" }],
    [
      "body_metrics",
      {
        unitSystem: "metric",
        age: 28,
        heightCm: 165,
        weightKg: 66,
        targetWeightKg: 58,
      },
    ],
    [
      "activity_safety",
      {
        activityFrequency: "light_1_2",
        workoutEnvironment: "home",
        sensitivities: ["knee"],
      },
    ],
  ];

  for (const [stepKey, payload] of steps) {
    const req = new Request(
      `http://localhost:3000/api/v1/sessions/${sessionId}/steps/${stepKey}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload }),
      },
    );
    const res = await patchStepRoute(req, {
      params: Promise.resolve({ sessionId, stepKey }),
    });
    expect(res.status).toBe(200);
  }

  const submitRes = await submitSessionRoute(
    new Request(`http://localhost:3000/api/v1/sessions/${sessionId}/submit`, {
      method: "POST",
    }),
    { params: Promise.resolve({ sessionId }) },
  );
  expect(submitRes.status).toBe(201);

  return { sessionId, userId };
}

async function fetchResult(
  sessionId: string,
  query = "",
  headers: Record<string, string> = {},
) {
  const req = new Request(
    `http://localhost:3000/api/v1/sessions/${sessionId}/result${query}`,
    { method: "GET", headers },
  );
  const res = await getResultRoute(req, {
    params: Promise.resolve({ sessionId }),
  });
  return { res, json: (await res.json()) as Record<string, unknown> };
}

async function postPay(
  payload: Record<string, unknown>,
  headers: Record<string, string> = {},
) {
  const rawBody = JSON.stringify(payload);
  const req = new Request("http://localhost:3000/pay", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: rawBody,
  });
  const res = await payRoute(req);
  return { res, json: (await res.json()) as Record<string, unknown> };
}

describe.skipIf(!db.available)(
  "E2E: Result DTO authorization, multi-channel /pay idempotency & concurrency",
  () => {
    afterEach(() => {
      if (originalRequireSig === undefined) {
        delete process.env.REQUIRE_PAYMENT_SIGNATURE;
      } else {
        process.env.REQUIRE_PAYMENT_SIGNATURE = originalRequireSig;
      }
      if (originalSecret === undefined) {
        delete process.env.MOCK_PAYMENT_SECRET;
      } else {
        process.env.MOCK_PAYMENT_SECRET = originalSecret;
      }
    });

    afterAll(async () => {
      await cleanupTestUsers(createdUserIds);
      await disconnectTestDb();
    });

    it("returns strictly sanitized FreeResultDto before payment even with spoofed ?paid=true and x-subscription: active headers", async () => {
      const { sessionId } = await createSubmittedSession();

      const { res, json } = await fetchResult(sessionId, "?paid=true&tier=PAID", {
        "x-subscription": "active",
        "x-paid": "true",
      });

      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(json.tier).toBe("FREE");
      expect(json.locked).toBe(true);

      const protectedKeys = [
        "recommendedKcal",
        "tdeeKcal",
        "dailyDeltaKcal",
        "macros",
        "targetDate",
        "estimatedWeeks",
        "forecastCurve",
        "exercisePlan",
        "nutrition",
        "timeline",
        "subscription",
      ];
      for (const key of protectedKeys) {
        expect(key in json).toBe(false);
      }
    });

    it("supports wechat, alipay, and credit_card payment channels, rejects invalid channels, and unlocks full GET /result DTO", async () => {
      for (const method of ["wechat", "alipay", "credit_card"] as const) {
        const { sessionId } = await createSubmittedSession();

        // Invalid paymentMethod is rejected with 400
        const invalidPay = await postPay({
          sessionId,
          paymentMethod: "bitcoin",
          planCode: "monthly_4w",
        });
        expect(invalidPay.res.status).toBe(400);

        // Valid payment unlocks session
        const paid = await postPay({
          sessionId,
          paymentMethod: method,
          planCode: "monthly_4w",
          idempotencyKey: `e2e:${method}:${crypto.randomUUID()}`,
        });
        expect(paid.res.status).toBe(201);
        expect(paid.json.idempotentReplay).toBe(false);
        expect(paid.json.paymentMethod).toBe(method);

        // GET /result now returns full unlocked DTO
        const result = await fetchResult(sessionId);
        expect(result.res.status).toBe(200);
        expect(result.json.tier).toBe("PAID");
        expect(result.json.locked).toBe(false);
        expect(result.json.nutrition).toBeDefined();
        expect(result.json.timeline).toBeDefined();
        expect(result.json.exercisePlan).toBeDefined();
        expect(
          (result.json.timeline as { forecastCurve: unknown[] }).forecastCurve
            .length,
        ).toBeGreaterThan(0);
      }
    });

    it("handles idempotent replay both WITH and WITHOUT idempotencyKey without extending expiresAt", async () => {
      // Case 1: With explicit idempotencyKey
      const s1 = await createSubmittedSession();
      const key = `idem:${crypto.randomUUID()}`;

      const first = await postPay({
        sessionId: s1.sessionId,
        paymentMethod: "wechat",
        planCode: "trial_1w",
        idempotencyKey: key,
      });
      expect(first.res.status).toBe(201);
      const firstSub = first.json.subscription as {
        id: string;
        expiresAt: string;
      };

      const replay = await postPay({
        sessionId: s1.sessionId,
        paymentMethod: "wechat",
        planCode: "trial_1w",
        idempotencyKey: key,
      });
      expect(replay.res.status).toBe(200);
      expect(replay.json.idempotentReplay).toBe(true);
      const replaySub = replay.json.subscription as {
        id: string;
        expiresAt: string;
      };
      expect(replaySub.id).toBe(firstSub.id);
      expect(replaySub.expiresAt).toBe(firstSub.expiresAt);

      // Case 2: Without idempotencyKey when user already has an unexpired ACTIVE subscription
      const s2 = await createSubmittedSession();
      const noKeyFirst = await postPay({
        sessionId: s2.sessionId,
        paymentMethod: "alipay",
        planCode: "monthly_4w",
      });
      expect(noKeyFirst.res.status).toBe(201);
      const noKeySub1 = noKeyFirst.json.subscription as {
        id: string;
        expiresAt: string;
      };

      const noKeySecond = await postPay({
        sessionId: s2.sessionId,
        paymentMethod: "alipay",
        planCode: "monthly_4w",
      });
      expect(noKeySecond.res.status).toBe(200);
      expect(noKeySecond.json.idempotentReplay).toBe(true);
      const noKeySub2 = noKeySecond.json.subscription as {
        id: string;
        expiresAt: string;
      };
      expect(noKeySub2.id).toBe(noKeySub1.id);
      expect(noKeySub2.expiresAt).toBe(noKeySub1.expiresAt);
    });

    it("protects concurrent Promise.all /pay requests so only 1 ACTIVE subscription exists per user", async () => {
      const { sessionId, userId } = await createSubmittedSession();
      const sharedKey = `concurrent:${crypto.randomUUID()}`;

      const results = await Promise.all(
        Array.from({ length: 5 }, () =>
          postPay({
            sessionId,
            paymentMethod: "wechat",
            planCode: "monthly_4w",
            idempotencyKey: sharedKey,
          }),
        ),
      );

      const statuses = results.map((r) => r.res.status);
      expect(statuses.filter((s) => s === 201)).toHaveLength(1);
      expect(statuses.filter((s) => s === 200)).toHaveLength(4);

      const prisma = getTestPrisma();
      const activeSubs = await prisma.subscription.findMany({
        where: { userId, status: "ACTIVE" },
      });
      expect(activeSubs).toHaveLength(1);

      const events = await prisma.paymentEvent.findMany({
        where: { idempotencyKey: sharedKey },
      });
      expect(events).toHaveLength(1);
    });

    it("enforces HMAC-SHA256 x-mock-signature when REQUIRE_PAYMENT_SIGNATURE=true (401 on invalid, 201 on valid)", async () => {
      const { sessionId } = await createSubmittedSession();
      const secret = "test-hmac-secret-arkon-2026";
      process.env.REQUIRE_PAYMENT_SIGNATURE = "true";
      process.env.MOCK_PAYMENT_SECRET = secret;

      const payload = {
        sessionId,
        paymentMethod: "credit_card",
        planCode: "quarterly_12w",
        idempotencyKey: `sig:${crypto.randomUUID()}`,
      };

      // Missing signature -> 401
      const missingSig = await postPay(payload);
      expect(missingSig.res.status).toBe(401);

      // Invalid signature -> 401
      const wrongSig = await postPay(payload, {
        "x-mock-signature": "deadbeef",
      });
      expect(wrongSig.res.status).toBe(401);

      // Valid HMAC-SHA256 signature -> 201
      const rawBody = JSON.stringify(payload);
      const validHmac = crypto
        .createHmac("sha256", secret)
        .update(rawBody, "utf8")
        .digest("hex");

      const validSig = await postPay(payload, {
        "x-mock-signature": validHmac,
      });
      expect(validSig.res.status).toBe(201);
      expect(validSig.json.paymentMethod).toBe("credit_card");
    });

    it("rejects reusing the same idempotencyKey across different sessions with 409 IDEMPOTENCY_KEY_CONFLICT", async () => {
      const s1 = await createSubmittedSession();
      const s2 = await createSubmittedSession();
      const sharedKey = `cross-session:${crypto.randomUUID()}`;

      const first = await postPay({
        sessionId: s1.sessionId,
        paymentMethod: "wechat",
        planCode: "monthly_4w",
        idempotencyKey: sharedKey,
      });
      expect(first.res.status).toBe(201);

      const second = await postPay({
        sessionId: s2.sessionId,
        paymentMethod: "wechat",
        planCode: "monthly_4w",
        idempotencyKey: sharedKey,
      });
      expect(second.res.status).toBe(409);
      const errObj = second.json.error as { code: string };
      expect(errObj.code).toBe("IDEMPOTENCY_KEY_CONFLICT");
    });

    it("blocks cross-session Cookie access with 403 SESSION_FORBIDDEN while allowing whitelisted demo sessions", async () => {
      const sessionA = await createSubmittedSession();
      const sessionB = await createSubmittedSession();

      // Cookie from sessionA trying to read sessionB -> 403
      const forbiddenResult = await fetchResult(sessionB.sessionId, "", {
        cookie: `arkon_session_id=${sessionA.sessionId}`,
      });
      expect(forbiddenResult.res.status).toBe(403);
      expect((forbiddenResult.json.error as { code: string }).code).toBe(
        "SESSION_FORBIDDEN",
      );

      // Cookie from sessionA trying to pay for sessionB -> 403
      const forbiddenPay = await postPay(
        {
          sessionId: sessionB.sessionId,
          paymentMethod: "wechat",
          planCode: "trial_1w",
          idempotencyKey: `forbid:${crypto.randomUUID()}`,
        },
        { cookie: `arkon_session_id=${sessionA.sessionId}` },
      );
      expect(forbiddenPay.res.status).toBe(403);

      // Same cookie accessing whitelisted demo sessions (seeded in CI) -> allowed (200)
      const demoPaid = await fetchResult(
        "11111111-1111-4111-8111-111111111111",
        "",
        { cookie: `arkon_session_id=${sessionA.sessionId}` },
      );
      expect(demoPaid.res.status).toBe(200);
      expect(demoPaid.json.tier).toBe("PAID");

      const demoFree = await fetchResult(
        "22222222-2222-4222-8222-222222222222",
        "",
        { cookie: `arkon_session_id=${sessionA.sessionId}` },
      );
      expect(demoFree.res.status).toBe(200);
      expect(demoFree.json.tier).toBe("FREE");
    });

    it("handles renewing an already-ACTIVE subscription with a NEW idempotencyKey while keeping exactly 1 ACTIVE subscription", async () => {
      const { sessionId, userId } = await createSubmittedSession();

      const first = await postPay({
        sessionId,
        paymentMethod: "wechat",
        planCode: "trial_1w",
        idempotencyKey: `renew-1:${crypto.randomUUID()}`,
      });
      expect(first.res.status).toBe(201);
      const firstExp = new Date(
        (first.json.subscription as { expiresAt: string }).expiresAt,
      ).getTime();

      const second = await postPay({
        sessionId,
        paymentMethod: "alipay",
        planCode: "monthly_4w",
        idempotencyKey: `renew-2:${crypto.randomUUID()}`,
      });
      expect(second.res.status).toBe(201);
      expect(second.json.idempotentReplay).toBe(false);
      const secondExp = new Date(
        (second.json.subscription as { expiresAt: string }).expiresAt,
      ).getTime();
      expect(secondExp).toBeGreaterThan(firstExp);

      const prisma = getTestPrisma();
      const activeSubs = await prisma.subscription.findMany({
        where: { userId, status: "ACTIVE" },
      });
      expect(activeSubs).toHaveLength(1);
    });

    it("rejects >64KB payload with 413 and non-JSON Content-Type with 415", async () => {
      const { sessionId } = await createSubmittedSession();

      // 415 Unsupported Media Type
      const nonJsonReq = new Request("http://localhost:3000/pay", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ sessionId }),
      });
      const res415 = await payRoute(nonJsonReq);
      expect(res415.status).toBe(415);

      // 413 Payload Too Large (> 64KB)
      const hugeBody = JSON.stringify({
        sessionId,
        idempotencyKey: "x".repeat(70 * 1024),
      });
      const hugeReq = new Request("http://localhost:3000/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: hugeBody,
      });
      const res413 = await payRoute(hugeReq);
      expect(res413.status).toBe(413);
    });
  },
);
