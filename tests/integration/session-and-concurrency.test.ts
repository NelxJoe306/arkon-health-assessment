import { afterAll, describe, expect, it } from "vitest";
import {
  checkDatabaseAvailability,
  cleanupTestUsers,
  disconnectTestDb,
} from "../helpers/db";
import { POST as createSessionRoute } from "@/app/api/v1/sessions/route";
import { GET as getSessionRoute } from "@/app/api/v1/sessions/[sessionId]/route";
import {
  DELETE as deleteStepRoute,
  PATCH as patchStepRoute,
} from "@/app/api/v1/sessions/[sessionId]/steps/[stepKey]/route";
import { POST as submitSessionRoute } from "@/app/api/v1/sessions/[sessionId]/submit/route";
import { GET as getResultRoute } from "@/app/api/v1/sessions/[sessionId]/result/route";

const db = await checkDatabaseAvailability();
const createdUserIds: string[] = [];

async function createSession() {
  const res = await createSessionRoute();
  expect(res.status).toBe(201);
  const body = (await res.json()) as {
    sessionId: string;
    userId: string;
    status: string;
    currentStep: string;
  };
  createdUserIds.push(body.userId);
  return { res, body };
}

async function patchStep(
  sessionId: string,
  stepKey: string,
  body: Record<string, unknown>,
) {
  const req = new Request(
    `http://localhost:3000/api/v1/sessions/${sessionId}/steps/${stepKey}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const res = await patchStepRoute(req, {
    params: Promise.resolve({ sessionId, stepKey }),
  });
  return { res, json: (await res.json()) as Record<string, unknown> };
}

async function deleteStep(sessionId: string, stepKey: string) {
  const req = new Request(
    `http://localhost:3000/api/v1/sessions/${sessionId}/steps/${stepKey}`,
    { method: "DELETE" },
  );
  const res = await deleteStepRoute(req, {
    params: Promise.resolve({ sessionId, stepKey }),
  });
  return { res, json: (await res.json()) as Record<string, unknown> };
}

async function getSession(sessionId: string) {
  const req = new Request(
    `http://localhost:3000/api/v1/sessions/${sessionId}`,
    { method: "GET" },
  );
  const res = await getSessionRoute(req, {
    params: Promise.resolve({ sessionId }),
  });
  return { res, json: (await res.json()) as Record<string, unknown> };
}

async function submitSession(sessionId: string) {
  const req = new Request(
    `http://localhost:3000/api/v1/sessions/${sessionId}/submit`,
    { method: "POST" },
  );
  const res = await submitSessionRoute(req, {
    params: Promise.resolve({ sessionId }),
  });
  return { res, json: (await res.json()) as Record<string, unknown> };
}

describe.skipIf(!db.available)(
  "Integration: session lifecycle, optimistic locking & concurrency",
  () => {
    afterAll(async () => {
      await cleanupTestUsers(createdUserIds);
      await disconnectTestDb();
    });

    it("supports step-by-step persistence, out-of-order saving, reload recovery, and idempotent submit with input_hash reuse", async () => {
      const { res: createRes, body: session } = await createSession();
      const setCookie = createRes.headers.get("set-cookie") || "";
      expect(setCookie).toContain("arkon_session_id=");
      expect(setCookie.toLowerCase()).toContain("httponly");

      // Out-of-order: save activity_safety first, then profile, then body_metrics (imperial)
      const s3 = await patchStep(session.sessionId, "activity_safety", {
        payload: {
          activityFrequency: "moderate_3_4",
          workoutEnvironment: "home",
          sensitivities: ["knee"],
        },
        clientSeq: 1,
      });
      expect(s3.res.status).toBe(200);

      const s1 = await patchStep(session.sessionId, "profile", {
        payload: { gender: "female", goal: "lose_weight" },
        clientSeq: 2,
      });
      expect(s1.res.status).toBe(200);

      const s2 = await patchStep(session.sessionId, "body_metrics", {
        payload: {
          unitSystem: "imperial",
          age: 29,
          heightFeet: 5,
          heightInches: 5,
          weightLbs: 145.5,
          targetWeightLbs: 127.9,
        },
        clientSeq: 3,
      });
      expect(s2.res.status).toBe(200);

      // Reload recovery
      const recovered = await getSession(session.sessionId);
      expect(recovered.res.status).toBe(200);
      const steps = recovered.json.steps as Record<string, unknown>;
      expect(Object.keys(steps).sort()).toEqual([
        "activity_safety",
        "body_metrics",
        "profile",
      ]);
      expect(recovered.json.isStale).toBe(false);

      // First submit -> 201 new immutable snapshot
      const sub1 = await submitSession(session.sessionId);
      expect(sub1.res.status).toBe(201);
      expect(sub1.json.reusedExistingSnapshot).toBe(false);

      // Second submit with unchanged steps -> 200 idempotent reuse of same assessmentId
      const sub2 = await submitSession(session.sessionId);
      expect(sub2.res.status).toBe(200);
      expect(sub2.json.reusedExistingSnapshot).toBe(true);
      expect(sub2.json.assessmentId).toBe(sub1.json.assessmentId);
    });

    it("handles concurrent Promise.all writes to different steps (profile + body_metrics) with zero conflict and zero data loss", async () => {
      const { body: session } = await createSession();

      const [profileRes, bodyRes] = await Promise.all([
        patchStep(session.sessionId, "profile", {
          payload: { gender: "male", goal: "lose_weight" },
          expectedVersion: 0,
          clientSeq: 1,
        }),
        patchStep(session.sessionId, "body_metrics", {
          payload: {
            unitSystem: "metric",
            age: 31,
            heightCm: 178,
            weightKg: 84,
            targetWeightKg: 76,
          },
          expectedVersion: 0,
          clientSeq: 1,
        }),
      ]);

      expect(profileRes.res.status).toBe(200);
      expect(bodyRes.res.status).toBe(200);

      const state = await getSession(session.sessionId);
      const steps = state.json.steps as Record<string, Record<string, unknown>>;
      expect(steps.profile).toEqual({ gender: "male", goal: "lose_weight" });
      expect(steps.body_metrics).toMatchObject({
        age: 31,
        heightCm: 178,
        weightKg: 84,
        targetWeightKg: 76,
      });
    });

    it("enforces per-step optimistic locking (409 Conflict with latestStep) and clientSeq stale packet protection", async () => {
      const { body: session } = await createSession();

      const init = await patchStep(session.sessionId, "profile", {
        payload: { gender: "male", goal: "maintain" },
        expectedVersion: 0,
        clientSeq: 5,
      });
      expect(init.res.status).toBe(200);
      expect((init.json.step as { version: number }).version).toBe(1);

      // Stale clientSeq (< 5) is safely ignored without overwriting
      const stale = await patchStep(session.sessionId, "profile", {
        payload: { gender: "female", goal: "lose_weight" },
        expectedVersion: 1,
        clientSeq: 2,
      });
      expect(stale.res.status).toBe(200);
      expect(stale.json.ignoredStaleSeq).toBe(true);
      expect((stale.json.step as { payload: unknown }).payload).toEqual({
        gender: "male",
        goal: "maintain",
      });

      // Valid update bumps version 1 -> 2
      const v2 = await patchStep(session.sessionId, "profile", {
        payload: { gender: "non_binary", goal: "gain_muscle" },
        expectedVersion: 1,
        clientSeq: 6,
      });
      expect(v2.res.status).toBe(200);
      expect((v2.json.step as { version: number }).version).toBe(2);

      // Outdated expectedVersion=1 returns 409 Conflict with latestStep snapshot
      const conflict = await patchStep(session.sessionId, "profile", {
        payload: { gender: "female", goal: "maintain" },
        expectedVersion: 1,
        clientSeq: 7,
      });
      expect(conflict.res.status).toBe(409);
      const errObj = conflict.json.error as {
        code: string;
        details: { latestStep: { version: number; payload: unknown } };
      };
      expect(errObj.code).toBe("VERSION_CONFLICT");
      expect(errObj.details.latestStep.version).toBe(2);
      expect(errObj.details.latestStep.payload).toEqual({
        gender: "non_binary",
        goal: "gain_muscle",
      });
    });

    it("supports DELETE undo, flags isStale=true after modifying steps post-submit, and rejects incomplete submit with 422 + missingSteps", async () => {
      const { body: session } = await createSession();

      await patchStep(session.sessionId, "profile", {
        payload: { gender: "male", goal: "lose_weight" },
      });

      // Missing body_metrics and activity_safety -> 422
      const missingSubmit = await submitSession(session.sessionId);
      expect(missingSubmit.res.status).toBe(422);
      const missingErr = missingSubmit.json.error as {
        code: string;
        details: { missingSteps: string[] };
      };
      expect(missingErr.code).toBe("MISSING_REQUIRED_STEPS");
      expect(missingErr.details.missingSteps).toEqual([
        "body_metrics",
        "activity_safety",
      ]);

      // Complete remaining steps and submit
      await patchStep(session.sessionId, "body_metrics", {
        payload: {
          unitSystem: "metric",
          age: 30,
          heightCm: 175,
          weightKg: 82,
          targetWeightKg: 74,
        },
      });
      await patchStep(session.sessionId, "activity_safety", {
        payload: {
          activityFrequency: "light_1_2",
          workoutEnvironment: "gym",
          sensitivities: [],
        },
      });

      const submitted = await submitSession(session.sessionId);
      expect(submitted.res.status).toBe(201);

      // Modify a step after submit -> isStale becomes true
      await patchStep(session.sessionId, "body_metrics", {
        payload: {
          unitSystem: "metric",
          age: 30,
          heightCm: 175,
          weightKg: 82,
          targetWeightKg: 72,
        },
      });
      const staleState = await getSession(session.sessionId);
      expect(staleState.json.isStale).toBe(true);

      // DELETE step undo -> session & GET /result both report isStale=true
      const del = await deleteStep(session.sessionId, "activity_safety");
      expect(del.res.status).toBe(200);
      expect(del.json.deleted).toBe(true);

      const afterDelete = await getSession(session.sessionId);
      const stepsAfter = afterDelete.json.steps as Record<string, unknown>;
      expect("activity_safety" in stepsAfter).toBe(false);
      expect(afterDelete.json.isStale).toBe(true);

      const resultAfterDelete = await getResultRoute(
        new Request(
          `http://localhost:3000/api/v1/sessions/${session.sessionId}/result`,
          { method: "GET" },
        ),
        { params: Promise.resolve({ sessionId: session.sessionId }) },
      );
      expect(resultAfterDelete.status).toBe(200);
      const resultJson = (await resultAfterDelete.json()) as Record<
        string,
        unknown
      >;
      expect(resultJson.isStale).toBe(true);
    });

    it("rejects invalid payloads and cross-step contradictions with HTTP 400/422", async () => {
      const { body: session } = await createSession();

      // Unknown extra field -> 400
      const badExtra = await patchStep(session.sessionId, "profile", {
        payload: { gender: "male", goal: "lose_weight", injected: true },
      });
      expect(badExtra.res.status).toBe(400);

      // Out-of-range age -> 400
      const badRange = await patchStep(session.sessionId, "body_metrics", {
        payload: {
          unitSystem: "metric",
          age: 12,
          heightCm: 170,
          weightKg: 70,
          targetWeightKg: 65,
        },
      });
      expect(badRange.res.status).toBe(400);

      // Valid profile (lose_weight), then contradictory targetWeightKg >= weightKg -> 422
      await patchStep(session.sessionId, "profile", {
        payload: { gender: "male", goal: "lose_weight" },
      });
      const contradiction = await patchStep(session.sessionId, "body_metrics", {
        payload: {
          unitSystem: "metric",
          age: 30,
          heightCm: 175,
          weightKg: 75,
          targetWeightKg: 80,
        },
      });
      expect(contradiction.res.status).toBe(422);
    });
  },
);
