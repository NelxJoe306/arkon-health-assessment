"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  PatchStepResultDto,
  SessionStateDto,
  StepResponseSnapshotDto,
} from "@/lib/services/session-service";
import type {
  ActivityFrequency,
  Gender,
  Goal,
  NormalizedBodyMetrics,
  Sensitivity,
  StepKey,
  UnitSystem,
  WorkoutEnvironment,
} from "@/lib/validation/schemas";

const STEPS: { key: StepKey; label: string; short: string }[] = [
  { key: "profile", label: "基础目标", short: "目标" },
  { key: "body_metrics", label: "身体指标", short: "指标" },
  { key: "activity_safety", label: "运动与护关节", short: "护关节" },
  { key: "confirm", label: "确认生成", short: "确认" },
];

interface ProfileForm {
  gender: Gender;
  goal: Goal;
}

interface BodyFormMetric {
  age: string;
  heightCm: string;
  weightKg: string;
  targetWeightKg: string;
}

interface BodyFormImperial {
  age: string;
  heightFeet: string;
  heightInches: string;
  weightLbs: string;
  targetWeightLbs: string;
}

interface ActivityForm {
  activityFrequency: ActivityFrequency;
  workoutEnvironment: WorkoutEnvironment;
  sensitivities: Sensitivity[];
}

interface UndoAction {
  stepKey: StepKey;
  label: string;
  previousPayload: Record<string, unknown> | null;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = round1(totalInches - feet * 12);
  if (inches >= 12) {
    return { feet: feet + 1, inches: 0 };
  }
  return { feet, inches };
}

function kgToLbs(kg: number): number {
  return round1(kg / 0.45359237);
}

function feetInchesToCm(feet: number, inches: number): number {
  return round1((feet * 12 + inches) * 2.54);
}

function lbsToKg(lbs: number): number {
  return round1(lbs * 0.45359237);
}

function getGentleBmiInsight(bmi: number | null) {
  if (bmi === null || !Number.isFinite(bmi) || bmi <= 0) {
    return {
      label: "输入身高与体重后实时预览",
      tone: "bg-[#F2ECE8] text-[#65615E]",
      note: "我们仅用 BMI 作为温和的基线参考，不会给出焦虑评判。",
      percent: 50,
    };
  }
  const percent = Math.max(5, Math.min(95, ((bmi - 15) / 22) * 100));
  if (bmi < 18.5) {
    return {
      label: "偏轻区间",
      tone: "bg-[#E6F6FF] text-[#0066A6]",
      note: "当前体重偏轻，建议优先关注营养均衡与力量储备，循序渐进提升体能。",
      percent,
    };
  }
  if (bmi < 25) {
    return {
      label: "健康区间",
      tone: "bg-[#E7F7EE] text-[#01753A]",
      note: "很棒的身体基础！接下来只需温和调整日常节奏与饮食结构。",
      percent,
    };
  }
  if (bmi < 30) {
    return {
      label: "温和调整区间",
      tone: "bg-[#FFF7D6] text-[#9A5B00]",
      note: "我们可以通过每周不超过 0.75 kg 的安全速率稳步减脂，轻松无压力。",
      percent,
    };
  }
  return {
    label: "护关节优先区间",
    tone: "bg-[#FFF4E5] text-[#B8630B]",
    note: "我们将优先为你匹配低冲击、护关节的运动节奏与可持续热量方案。",
    percent,
  };
}

interface AssessmentWizardProps {
  initialSessionId?: string;
}

export function AssessmentWizard({ initialSessionId }: AssessmentWizardProps) {
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(
    initialSessionId ?? null,
  );
  const [initializing, setInitializing] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [stepVersions, setStepVersions] = useState<
    Partial<Record<StepKey, number>>
  >({});
  const [savedSnapshots, setSavedSnapshots] = useState<
    Partial<Record<StepKey, Record<string, unknown>>>
  >({});

  // Form state
  const [profile, setProfile] = useState<ProfileForm>({
    gender: "female",
    goal: "lose_weight",
  });
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("metric");
  const [metricForm, setMetricForm] = useState<BodyFormMetric>({
    age: "29",
    heightCm: "166",
    weightKg: "64",
    targetWeightKg: "58",
  });
  const [imperialForm, setImperialForm] = useState<BodyFormImperial>(() => {
    const fi = cmToFeetInches(166);
    return {
      age: "29",
      heightFeet: String(fi.feet),
      heightInches: String(fi.inches),
      weightLbs: String(kgToLbs(64)),
      targetWeightLbs: String(kgToLbs(58)),
    };
  });
  const [activity, setActivity] = useState<ActivityForm>({
    activityFrequency: "light_1_2",
    workoutEnvironment: "home",
    sensitivities: [],
  });
  const [email, setEmail] = useState("");

  // UI status state
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveBadge, setSaveBadge] = useState<string>("实时云端保存");
  const [formError, setFormError] = useState<string | null>(null);
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const clientSeqRef = useRef<number>(1);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyStepPayloadToLocalState = useCallback(
    (stepKey: StepKey, payload: Record<string, unknown>) => {
      if (stepKey === "profile") {
        const g = payload.gender as Gender | undefined;
        const goal = payload.goal as Goal | undefined;
        if (g && goal) {
          setProfile({ gender: g, goal });
        }
      } else if (stepKey === "body_metrics") {
        const bm = payload as unknown as Partial<NormalizedBodyMetrics>;
        if (
          typeof bm.age === "number" &&
          typeof bm.heightCm === "number" &&
          typeof bm.weightKg === "number" &&
          typeof bm.targetWeightKg === "number"
        ) {
          const prefUnit: UnitSystem =
            bm.unitSystem === "imperial" ? "imperial" : "metric";
          setUnitSystem(prefUnit);
          setMetricForm({
            age: String(bm.age),
            heightCm: String(bm.heightCm),
            weightKg: String(bm.weightKg),
            targetWeightKg: String(bm.targetWeightKg),
          });
          const fi = cmToFeetInches(bm.heightCm);
          setImperialForm({
            age: String(bm.age),
            heightFeet: String(fi.feet),
            heightInches: String(fi.inches),
            weightLbs: String(kgToLbs(bm.weightKg)),
            targetWeightLbs: String(kgToLbs(bm.targetWeightKg)),
          });
        }
      } else if (stepKey === "activity_safety") {
        const freq = payload.activityFrequency as ActivityFrequency | undefined;
        const env = payload.workoutEnvironment as
          | WorkoutEnvironment
          | undefined;
        const sens = Array.isArray(payload.sensitivities)
          ? (payload.sensitivities as Sensitivity[])
          : [];
        if (freq && env) {
          setActivity({
            activityFrequency: freq,
            workoutEnvironment: env,
            sensitivities: sens,
          });
        }
      } else if (stepKey === "confirm") {
        if (typeof payload.email === "string") {
          setEmail(payload.email);
        }
      }
    },
    [],
  );

  const hydrateFromSession = useCallback(
    (state: SessionStateDto) => {
      setSessionId(state.sessionId);
      setStepVersions(state.stepVersions ?? {});
      setSavedSnapshots(state.steps ?? {});

      let maxSeq = 0;
      if (state.stepDetails) {
        for (const detail of Object.values(state.stepDetails)) {
          if (detail && detail.clientSeq > maxSeq) {
            maxSeq = detail.clientSeq;
          }
        }
      }
      clientSeqRef.current = Math.max(clientSeqRef.current, maxSeq + 1);

      for (const s of STEPS) {
        const data = state.steps?.[s.key];
        if (data) {
          applyStepPayloadToLocalState(s.key, data);
        }
      }

      // Restore user's furthest step
      const restoredIdx = STEPS.findIndex((s) => s.key === state.currentStep);
      if (restoredIdx >= 0) {
        setStepIndex(restoredIdx);
      }
    },
    [applyStepPayloadToLocalState],
  );

  const createFreshSession = useCallback(async () => {
    const res = await fetch("/api/v1/sessions", { method: "POST" });
    if (!res.ok) {
      throw new Error("无法创建测评会话，请检查数据库连接。");
    }
    const created = (await res.json()) as { sessionId: string };
    setSessionId(created.sessionId);
    setStepVersions({});
    setSavedSnapshots({});
    clientSeqRef.current = 1;
    setStepIndex(0);
    return created.sessionId;
  }, []);

  // Initialize or restore session on mount
  useEffect(() => {
    let cancelled = false;

    async function init() {
      setInitializing(true);
      setFormError(null);
      try {
        if (initialSessionId) {
          const res = await fetch(`/api/v1/sessions/${initialSessionId}`, {
            cache: "no-store",
          });
          if (res.ok) {
            const state = (await res.json()) as SessionStateDto;
            if (!cancelled) {
              hydrateFromSession(state);
              setSaveBadge("已自动恢复上次进度");
            }
            return;
          }
        }

        if (!cancelled) {
          await createFreshSession();
          setSaveBadge("新测评已准备就绪");
        }
      } catch (err) {
        if (!cancelled) {
          setFormError(
            err instanceof Error ? err.message : "初始化测评失败，请稍后重试。",
          );
        }
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [initialSessionId, hydrateFromSession, createFreshSession]);

  // Clean up undo timer on unmount
  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  // Compute live metric values for BMI preview & cross-step hint
  const liveMetrics = useMemo(() => {
    if (unitSystem === "metric") {
      const h = Number(metricForm.heightCm);
      const w = Number(metricForm.weightKg);
      const tw = Number(metricForm.targetWeightKg);
      const bmi =
        Number.isFinite(h) && h > 0 && Number.isFinite(w) && w > 0
          ? round1(w / ((h / 100) * (h / 100)))
          : null;
      return { heightCm: h, weightKg: w, targetWeightKg: tw, bmi };
    }

    const ft = Number(imperialForm.heightFeet);
    const inc = Number(imperialForm.heightInches);
    const wLbs = Number(imperialForm.weightLbs);
    const twLbs = Number(imperialForm.targetWeightLbs);
    const h =
      Number.isFinite(ft) && Number.isFinite(inc)
        ? feetInchesToCm(ft, inc)
        : Number.NaN;
    const w = Number.isFinite(wLbs) ? lbsToKg(wLbs) : Number.NaN;
    const tw = Number.isFinite(twLbs) ? lbsToKg(twLbs) : Number.NaN;
    const bmi =
      Number.isFinite(h) && h > 0 && Number.isFinite(w) && w > 0
        ? round1(w / ((h / 100) * (h / 100)))
        : null;
    return { heightCm: h, weightKg: w, targetWeightKg: tw, bmi };
  }, [unitSystem, metricForm, imperialForm]);

  const bmiInsight = useMemo(
    () => getGentleBmiInsight(liveMetrics.bmi),
    [liveMetrics.bmi],
  );

  const crossStepHint = useMemo(() => {
    const { weightKg, targetWeightKg } = liveMetrics;
    if (!Number.isFinite(weightKg) || !Number.isFinite(targetWeightKg)) {
      return null;
    }
    if (profile.goal === "lose_weight" && targetWeightKg >= weightKg) {
      return "你选择了「温和减脂」，目标体重需要低于当前体重。";
    }
    if (profile.goal === "gain_muscle" && targetWeightKg < weightKg) {
      return "你选择了「稳步增肌」，目标体重不能低于当前体重。";
    }
    if (
      profile.goal === "maintain" &&
      Math.abs(targetWeightKg - weightKg) > 2
    ) {
      return "你选择了「维持状态」，目标体重需在当前体重 ±2 kg 范围内。";
    }
    return null;
  }, [liveMetrics, profile.goal]);

  function handleUnitSwitch(nextUnit: UnitSystem) {
    if (nextUnit === unitSystem) return;
    if (nextUnit === "imperial") {
      const h = Number(metricForm.heightCm);
      const w = Number(metricForm.weightKg);
      const tw = Number(metricForm.targetWeightKg);
      const fi = Number.isFinite(h) && h > 0 ? cmToFeetInches(h) : { feet: 5, inches: 5 };
      setImperialForm({
        age: metricForm.age,
        heightFeet: String(fi.feet),
        heightInches: String(fi.inches),
        weightLbs: Number.isFinite(w) && w > 0 ? String(kgToLbs(w)) : "140",
        targetWeightLbs:
          Number.isFinite(tw) && tw > 0 ? String(kgToLbs(tw)) : "128",
      });
    } else {
      const ft = Number(imperialForm.heightFeet);
      const inc = Number(imperialForm.heightInches);
      const wLbs = Number(imperialForm.weightLbs);
      const twLbs = Number(imperialForm.targetWeightLbs);
      setMetricForm({
        age: imperialForm.age,
        heightCm:
          Number.isFinite(ft) && Number.isFinite(inc)
            ? String(feetInchesToCm(ft, inc))
            : "166",
        weightKg:
          Number.isFinite(wLbs) && wLbs > 0 ? String(lbsToKg(wLbs)) : "64",
        targetWeightKg:
          Number.isFinite(twLbs) && twLbs > 0 ? String(lbsToKg(twLbs)) : "58",
      });
    }
    setUnitSystem(nextUnit);
  }

  function showUndoBar(action: UndoAction) {
    setUndoAction(action);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setUndoAction(null);
    }, 8000);
  }

  async function saveStep(
    stepKey: StepKey,
    payload: Record<string, unknown>,
    options?: { skipUndoToast?: boolean },
  ): Promise<boolean> {
    if (!sessionId) return false;

    setSaving(true);
    setFormError(null);
    setConflictBanner(null);
    setSaveBadge("正在保存...");

    const expectedVersion = stepVersions[stepKey] ?? 0;
    const seq = clientSeqRef.current++;
    const previousPayload = savedSnapshots[stepKey] ?? null;

    try {
      const res = await fetch(
        `/api/v1/sessions/${sessionId}/steps/${stepKey}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            payload,
            expectedVersion,
            clientSeq: seq,
          }),
        },
      );

      const body = await res.json();

      if (res.status === 409) {
        const latestStep = body?.error?.details?.latestStep as
          | StepResponseSnapshotDto
          | null
          | undefined;
        if (latestStep) {
          setStepVersions((prev) => ({
            ...prev,
            [stepKey]: latestStep.version,
          }));
          setSavedSnapshots((prev) => ({
            ...prev,
            [stepKey]: latestStep.payload,
          }));
          applyStepPayloadToLocalState(stepKey, latestStep.payload);
          clientSeqRef.current = Math.max(
            clientSeqRef.current,
            latestStep.clientSeq + 1,
          );
        }
        setConflictBanner(
          "检测到你在其他窗口更新过这一步，已自动为你同步服务端最新版本，确认后再次点击继续即可。",
        );
        setSaveBadge("已同步最新版本");
        return false;
      }

      if (!res.ok) {
        setFormError(
          body?.error?.message ?? "该步骤数据校验未通过，请检查输入范围。",
        );
        setSaveBadge("需要检查输入");
        return false;
      }

      const result = body as PatchStepResultDto;
      setStepVersions((prev) => ({
        ...prev,
        [stepKey]: result.step.version,
      }));
      setSavedSnapshots((prev) => ({
        ...prev,
        [stepKey]: result.step.payload,
      }));
      setSaveBadge("已自动保存");

      if (!options?.skipUndoToast) {
        const stepLabel =
          STEPS.find((s) => s.key === stepKey)?.label ?? "当前步骤";
        showUndoBar({
          stepKey,
          label: `已保存「${stepLabel}」`,
          previousPayload,
        });
      }

      return true;
    } catch {
      setFormError("网络请求失败，请检查网络后重试。");
      setSaveBadge("保存失败");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleUndo() {
    if (!undoAction || !sessionId || saving) return;
    const action = undoAction;
    setUndoAction(null);

    if (action.previousPayload === null) {
      // Step did not exist before -> DELETE step
      setSaving(true);
      try {
        const res = await fetch(
          `/api/v1/sessions/${sessionId}/steps/${action.stepKey}`,
          { method: "DELETE" },
        );
        if (res.ok) {
          setStepVersions((prev) => {
            const next = { ...prev };
            delete next[action.stepKey];
            return next;
          });
          setSavedSnapshots((prev) => {
            const next = { ...prev };
            delete next[action.stepKey];
            return next;
          });
          const targetIdx = STEPS.findIndex((s) => s.key === action.stepKey);
          if (targetIdx >= 0) {
            setDirection(-1);
            setStepIndex(targetIdx);
          }
          setSaveBadge("已撤销该步保存");
        }
      } finally {
        setSaving(false);
      }
    } else {
      // Restore prior snapshot via PATCH (convert stored normalized imperial body_metrics back to input schema)
      applyStepPayloadToLocalState(action.stepKey, action.previousPayload);
      let restorePayload: Record<string, unknown> = action.previousPayload;
      if (
        action.stepKey === "body_metrics" &&
        action.previousPayload.unitSystem === "imperial" &&
        typeof action.previousPayload.heightCm === "number" &&
        typeof action.previousPayload.weightKg === "number" &&
        typeof action.previousPayload.targetWeightKg === "number" &&
        typeof action.previousPayload.age === "number"
      ) {
        const fi = cmToFeetInches(action.previousPayload.heightCm);
        restorePayload = {
          unitSystem: "imperial",
          age: Math.round(action.previousPayload.age),
          heightFeet: fi.feet,
          heightInches: fi.inches,
          weightLbs: kgToLbs(action.previousPayload.weightKg),
          targetWeightLbs: kgToLbs(action.previousPayload.targetWeightKg),
        };
      }
      const ok = await saveStep(action.stepKey, restorePayload, {
        skipUndoToast: true,
      });
      if (ok) {
        const targetIdx = STEPS.findIndex((s) => s.key === action.stepKey);
        if (targetIdx >= 0) {
          setDirection(-1);
          setStepIndex(targetIdx);
        }
        setSaveBadge("已恢复上一次填写内容");
      }
    }
  }

  function buildCurrentStepPayload(
    stepKey: StepKey,
  ): Record<string, unknown> | null {
    if (stepKey === "profile") {
      return {
        gender: profile.gender,
        goal: profile.goal,
      };
    }

    if (stepKey === "body_metrics") {
      if (unitSystem === "metric") {
        const age = Number(metricForm.age);
        const heightCm = Number(metricForm.heightCm);
        const weightKg = Number(metricForm.weightKg);
        const targetWeightKg = Number(metricForm.targetWeightKg);
        if (
          !Number.isFinite(age) ||
          !Number.isFinite(heightCm) ||
          !Number.isFinite(weightKg) ||
          !Number.isFinite(targetWeightKg)
        ) {
          setFormError("请填写完整的有效数字。");
          return null;
        }
        return {
          unitSystem: "metric",
          age: Math.round(age),
          heightCm,
          weightKg,
          targetWeightKg,
        };
      }

      const age = Number(imperialForm.age);
      const heightFeet = Number(imperialForm.heightFeet);
      const heightInches = Number(imperialForm.heightInches);
      const weightLbs = Number(imperialForm.weightLbs);
      const targetWeightLbs = Number(imperialForm.targetWeightLbs);
      if (
        !Number.isFinite(age) ||
        !Number.isFinite(heightFeet) ||
        !Number.isFinite(heightInches) ||
        !Number.isFinite(weightLbs) ||
        !Number.isFinite(targetWeightLbs)
      ) {
        setFormError("请填写完整的有效数字。");
        return null;
      }
      return {
        unitSystem: "imperial",
        age: Math.round(age),
        heightFeet: Math.round(heightFeet),
        heightInches,
        weightLbs,
        targetWeightLbs,
      };
    }

    if (stepKey === "activity_safety") {
      return {
        activityFrequency: activity.activityFrequency,
        workoutEnvironment: activity.workoutEnvironment,
        sensitivities: activity.sensitivities,
      };
    }

    return {
      email: email.trim() || undefined,
      acceptedTerms: true,
    };
  }

  async function handleNextStep() {
    const currentStep = STEPS[stepIndex];
    if (!currentStep) return;

    if (currentStep.key === "body_metrics" && crossStepHint) {
      setFormError(crossStepHint);
      return;
    }

    const payload = buildCurrentStepPayload(currentStep.key);
    if (!payload) return;

    const ok = await saveStep(currentStep.key, payload);
    if (!ok) return;

    if (stepIndex < STEPS.length - 1) {
      setDirection(1);
      setStepIndex((i) => i + 1);
    }
  }

  async function handleSubmitAll() {
    if (!sessionId || submitting) return;
    setSubmitting(true);
    setFormError(null);

    try {
      // Save optional confirm step first
      const confirmPayload = buildCurrentStepPayload("confirm");
      if (confirmPayload) {
        const saved = await saveStep("confirm", confirmPayload, {
          skipUndoToast: true,
        });
        if (!saved) return;
      }

      const res = await fetch(`/api/v1/sessions/${sessionId}/submit`, {
        method: "POST",
      });
      const body = await res.json();

      if (res.status === 422 && Array.isArray(body?.error?.details?.missingSteps)) {
        const missing = body.error.details.missingSteps as StepKey[];
        const firstMissingIdx = STEPS.findIndex((s) => s.key === missing[0]);
        if (firstMissingIdx >= 0) {
          setDirection(-1);
          setStepIndex(firstMissingIdx);
        }
        setFormError("请先完成标示的必填步骤再生成报告。");
        return;
      }

      if (!res.ok) {
        setFormError(
          body?.error?.message ?? "生成方案失败，请核对已填写数据。",
        );
        return;
      }

      router.push(`/result/${sessionId}`);
    } catch {
      setFormError("网络请求异常，请重试。");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmReset() {
    if (resetting) return;
    setResetting(true);
    try {
      await createFreshSession();
      setProfile({ gender: "female", goal: "lose_weight" });
      setUnitSystem("metric");
      setMetricForm({
        age: "29",
        heightCm: "166",
        weightKg: "64",
        targetWeightKg: "58",
      });
      setActivity({
        activityFrequency: "light_1_2",
        workoutEnvironment: "home",
        sensitivities: [],
      });
      setEmail("");
      setUndoAction(null);
      setConflictBanner(null);
      setFormError(null);
      setResetModalOpen(false);
      setSaveBadge("已开启全新测评");
    } finally {
      setResetting(false);
    }
  }

  function toggleSensitivity(item: Sensitivity) {
    setActivity((prev) => {
      const exists = prev.sensitivities.includes(item);
      return {
        ...prev,
        sensitivities: exists
          ? prev.sensitivities.filter((s) => s !== item)
          : [...prev.sensitivities, item],
      };
    });
  }

  if (initializing) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16">
        <Loader2 className="h-9 w-9 animate-spin text-[#FF7E1D]" />
        <p className="mt-4 text-sm font-medium text-[#65615E]">
          正在为你准备专属 4 步健康测评...
        </p>
      </main>
    );
  }

  const currentStep = STEPS[stepIndex];

  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8">
      {/* Sticky Step Progress Bar */}
      <div className="sticky top-[65px] z-20 rounded-[24px] border border-[#E8DFD9] bg-white/95 p-4 backdrop-blur-md hs-card-shadow">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#FFF7D6] px-3 py-1 text-xs font-bold text-[#9A5B00] tabular-nums">
              第 {stepIndex + 1} / {STEPS.length} 步
            </span>
            <span className="text-sm font-bold text-[#2D2C2B]">
              {currentStep.label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 rounded-full bg-[#E7F7EE] px-3 py-1 text-[11px] font-semibold text-[#01753A] sm:inline-flex">
              <CheckCircle2 className="h-3 w-3" />
              {saveBadge}
            </span>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#8E8883] transition-colors hover:bg-[#F2ECE8] hover:text-[#2D2C2B]"
              title="清空重来"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">重来</span>
            </button>
          </div>
        </div>

        {/* 4-segment layoutId pill progress */}
        <div className="mt-3 grid grid-cols-4 gap-2">
          {STEPS.map((s, idx) => {
            const isCompleted = Boolean(savedSnapshots[s.key]);
            const isActive = idx === stepIndex;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  if (idx !== stepIndex) {
                    setDirection(idx > stepIndex ? 1 : -1);
                    setStepIndex(idx);
                    setFormError(null);
                  }
                }}
                className="group relative flex flex-col items-start gap-1.5 text-left"
              >
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#F2ECE8]">
                  {isActive && (
                    <motion.div
                      layoutId="assess-progress-active"
                      transition={{ type: "spring", stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#FF7E1D]"
                    />
                  )}
                  {!isActive && isCompleted && (
                    <div className="h-full w-full rounded-full bg-[#01A652]" />
                  )}
                </div>
                <span
                  className={`text-[11px] font-semibold transition-colors ${
                    isActive
                      ? "text-[#2D2C2B]"
                      : isCompleted
                        ? "text-[#01A652]"
                        : "text-[#8E8883]"
                  }`}
                >
                  {s.short}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optimistic Lock Conflict Sync Notice */}
      {conflictBanner && (
        <div className="mt-4 flex items-start gap-2.5 rounded-[18px] border border-[#E58A2B]/35 bg-[#FFF4E5] px-4 py-3 text-xs font-medium text-[#8A4A07]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E58A2B]" />
          <span>{conflictBanner}</span>
        </div>
      )}

      {/* Error Alert */}
      {formError && (
        <div
          role="alert"
          className="mt-4 rounded-[18px] border border-[#D9534F]/30 bg-[#FFF0F0] px-4 py-3 text-sm font-medium text-[#B83B37]"
        >
          {formError}
        </div>
      )}

      {/* Animated Step Card */}
      <div className="mt-5 overflow-hidden rounded-[32px] border border-[#E8DFD9] bg-white p-6 hs-card-shadow-lg sm:p-8">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentStep.key}
            custom={direction}
            initial={{ opacity: 0, x: direction * 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -28 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            {/* STEP 1: PROFILE */}
            {currentStep.key === "profile" && (
              <div className="space-y-7">
                <div>
                  <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B]">
                    先了解一下你的基本目标
                  </h1>
                  <p className="mt-1.5 text-sm text-[#65615E]">
                    这些信息仅用于 Mifflin-St Jeor 代谢公式和安全热量下限计算。
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#8E8883]">
                    生理参考性别
                  </label>
                  <div className="mt-2.5 grid grid-cols-3 gap-3">
                    {(
                      [
                        { value: "female", label: "女性", hint: "下限 1200 kcal" },
                        { value: "male", label: "男性", hint: "下限 1500 kcal" },
                        {
                          value: "non_binary",
                          label: "中性 / 不指定",
                          hint: "下限 1350 kcal",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = profile.gender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setProfile((p) => ({ ...p, gender: opt.value }))
                          }
                          className={`rounded-[20px] border p-4 text-left transition-all ${
                            active
                              ? "border-[#FF7E1D] bg-[#FFF7D6]/55 ring-2 ring-[#FF7E1D]/20"
                              : "border-[#E8DFD9] bg-[#F9F4F2]/60 hover:bg-[#F2ECE8]/70"
                          }`}
                        >
                          <div className="text-base font-bold text-[#2D2C2B]">
                            {opt.label}
                          </div>
                          <div className="mt-1 text-[11px] font-medium text-[#8E8883] tabular-nums">
                            {opt.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#8E8883]">
                    你最希望达成的健康目标
                  </label>
                  <div className="mt-2.5 space-y-3">
                    {(
                      [
                        {
                          value: "lose_weight",
                          title: "温和减脂",
                          desc: "每周不超过 0.75 kg 安全减重，保住精力与代谢",
                          dot: "bg-[#FF7E1D]",
                        },
                        {
                          value: "maintain",
                          title: "维持体态与精力",
                          desc: "均衡热量摄入，养成稳定舒适的日常运动习惯",
                          dot: "bg-[#01A652]",
                        },
                        {
                          value: "gain_muscle",
                          title: "稳步增肌塑形",
                          desc: "温和热量盈余（≤ 0.4 kg/周）配合渐进力量训练",
                          dot: "bg-[#00A4FF]",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = profile.goal === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setProfile((p) => ({ ...p, goal: opt.value }))
                          }
                          className={`flex w-full items-center justify-between gap-4 rounded-[20px] border p-4 text-left transition-all ${
                            active
                              ? "border-[#FF7E1D] bg-[#FFF7D6]/50 ring-2 ring-[#FF7E1D]/20"
                              : "border-[#E8DFD9] bg-white hover:bg-[#F9F4F2]"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${opt.dot}`}
                            />
                            <div>
                              <div className="text-base font-bold text-[#2D2C2B]">
                                {opt.title}
                              </div>
                              <div className="mt-0.5 text-xs text-[#65615E]">
                                {opt.desc}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              active
                                ? "border-transparent bg-[#FF7E1D] text-white"
                                : "border-[#D3C6BE] bg-white"
                            }`}
                          >
                            {active && <Check className="h-3.5 w-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: BODY METRICS */}
            {currentStep.key === "body_metrics" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B]">
                      输入基础身体指标
                    </h1>
                    <p className="mt-1 text-sm text-[#65615E]">
                      支持公制与英制自由切换，后台将统一换算为公制安全存档。
                    </p>
                  </div>

                  {/* Metric / Imperial layoutId toggle */}
                  <div className="inline-flex rounded-full bg-[#F2ECE8] p-1">
                    {(
                      [
                        { id: "metric", label: "公制 cm/kg" },
                        { id: "imperial", label: "英制 ft/lbs" },
                      ] as const
                    ).map((u) => {
                      const active = unitSystem === u.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleUnitSwitch(u.id)}
                          className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            active ? "text-[#2D2C2B]" : "text-[#65615E]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="unit-switch"
                              transition={{
                                type: "spring",
                                stiffness: 360,
                                damping: 30,
                              }}
                              className="absolute inset-0 rounded-full bg-white hs-card-shadow"
                            />
                          )}
                          <span className="relative z-10">{u.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {unitSystem === "metric" ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#65615E]">
                        年龄（16–90 岁）
                      </span>
                      <input
                        type="number"
                        min={16}
                        max={90}
                        value={metricForm.age}
                        onChange={(e) =>
                          setMetricForm((f) => ({ ...f, age: e.target.value }))
                        }
                        className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-4 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#65615E]">
                        身高（cm，120–230）
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min={120}
                        max={230}
                        value={metricForm.heightCm}
                        onChange={(e) =>
                          setMetricForm((f) => ({
                            ...f,
                            heightCm: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-4 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#65615E]">
                        当前体重（kg，30–250）
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        min={30}
                        max={250}
                        value={metricForm.weightKg}
                        onChange={(e) =>
                          setMetricForm((f) => ({
                            ...f,
                            weightKg: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-4 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#65615E]">
                        目标体重（kg，30–250）
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        min={30}
                        max={250}
                        value={metricForm.targetWeightKg}
                        onChange={(e) =>
                          setMetricForm((f) => ({
                            ...f,
                            targetWeightKg: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-4 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#65615E]">
                        年龄（16–90 岁）
                      </span>
                      <input
                        type="number"
                        min={16}
                        max={90}
                        value={imperialForm.age}
                        onChange={(e) =>
                          setImperialForm((f) => ({
                            ...f,
                            age: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-4 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-xs font-semibold text-[#65615E]">
                          身高（ft）
                        </span>
                        <input
                          type="number"
                          min={3}
                          max={7}
                          value={imperialForm.heightFeet}
                          onChange={(e) =>
                            setImperialForm((f) => ({
                              ...f,
                              heightFeet: e.target.value,
                            }))
                          }
                          className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-3.5 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-semibold text-[#65615E]">
                          英寸（in）
                        </span>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={11.9}
                          value={imperialForm.heightInches}
                          onChange={(e) =>
                            setImperialForm((f) => ({
                              ...f,
                              heightInches: e.target.value,
                            }))
                          }
                          className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-3.5 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#65615E]">
                        当前体重（lbs）
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min={66}
                        max={551}
                        value={imperialForm.weightLbs}
                        onChange={(e) =>
                          setImperialForm((f) => ({
                            ...f,
                            weightLbs: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-4 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#65615E]">
                        目标体重（lbs）
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min={66}
                        max={551}
                        value={imperialForm.targetWeightLbs}
                        onChange={(e) =>
                          setImperialForm((f) => ({
                            ...f,
                            targetWeightLbs: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-4 py-3 text-base font-semibold text-[#2D2C2B] tabular-nums focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                {crossStepHint && (
                  <div className="rounded-[16px] border border-[#E58A2B]/35 bg-[#FFF4E5] px-4 py-3 text-xs font-semibold text-[#8A4A07]">
                    {crossStepHint}
                  </div>
                )}

                {/* Live Gentle BMI Insight Card */}
                <div className="rounded-[22px] bg-[#F9F4F2] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#65615E]">
                        实时温和 BMI 提示
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${bmiInsight.tone}`}
                      >
                        {bmiInsight.label}
                      </span>
                    </div>
                    <span className="text-2xl font-bold text-[#2D2C2B] tabular-nums">
                      {liveMetrics.bmi !== null
                        ? liveMetrics.bmi.toFixed(1)
                        : "--"}
                    </span>
                  </div>

                  {/* Gentle spectrum bar */}
                  <div className="relative mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-[#00A4FF] via-[#01A652] via-50% to-[#FF7E1D]">
                    {liveMetrics.bmi !== null && (
                      <motion.div
                        animate={{ left: `${bmiInsight.percent}%` }}
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 26,
                        }}
                        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#2D2C2B] shadow"
                      />
                    )}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#65615E]">
                    {bmiInsight.note}
                  </p>
                </div>
              </div>
            )}

            {/* STEP 3: ACTIVITY & JOINT SAFETY */}
            {currentStep.key === "activity_safety" && (
              <div className="space-y-7">
                <div>
                  <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B]">
                    日常活动与护关节偏好
                  </h1>
                  <p className="mt-1.5 text-sm text-[#65615E]">
                    告诉我们你的运动习惯与需要特别呵护的部位，系统会自动为你替换高冲击动作。
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#8E8883]">
                    每周日常运动频率
                  </label>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                    {(
                      [
                        {
                          value: "sedentary",
                          label: "久坐为主",
                          desc: "几乎不运动，日常步行较少",
                        },
                        {
                          value: "light_1_2",
                          label: "轻度活动 · 1–2 次/周",
                          desc: "偶尔散步、轻瑜伽或拉伸",
                        },
                        {
                          value: "moderate_3_4",
                          label: "规律运动 · 3–4 次/周",
                          desc: "中等强度有氧或力量训练",
                        },
                        {
                          value: "active_5_plus",
                          label: "高频活跃 · 5+ 次/周",
                          desc: "几乎每天保持体能训练",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = activity.activityFrequency === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setActivity((a) => ({
                              ...a,
                              activityFrequency: opt.value,
                            }))
                          }
                          className={`rounded-[18px] border p-4 text-left transition-all ${
                            active
                              ? "border-[#FF7E1D] bg-[#FFF7D6]/55 ring-2 ring-[#FF7E1D]/20"
                              : "border-[#E8DFD9] bg-white hover:bg-[#F9F4F2]"
                          }`}
                        >
                          <div className="text-sm font-bold text-[#2D2C2B]">
                            {opt.label}
                          </div>
                          <div className="mt-1 text-xs text-[#65615E]">
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#8E8883]">
                    偏好的训练场景
                  </label>
                  <div className="mt-2.5 grid grid-cols-3 gap-3">
                    {(
                      [
                        { value: "home", label: "居家徒手", hint: "瑜伽垫即可" },
                        { value: "gym", label: "健身房", hint: "器械/哑铃" },
                        { value: "outdoor", label: "户外活动", hint: "健步/公园" },
                      ] as const
                    ).map((opt) => {
                      const active = activity.workoutEnvironment === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setActivity((a) => ({
                              ...a,
                              workoutEnvironment: opt.value,
                            }))
                          }
                          className={`rounded-[18px] border p-3.5 text-center transition-all ${
                            active
                              ? "border-[#0061EF] bg-[#E6F6FF]/60 ring-2 ring-[#0061EF]/20"
                              : "border-[#E8DFD9] bg-white hover:bg-[#F9F4F2]"
                          }`}
                        >
                          <div className="text-sm font-bold text-[#2D2C2B]">
                            {opt.label}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#8E8883]">
                            {opt.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#8E8883]">
                      需要重点保护的关节部位（可多选，无则不选）
                    </label>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {(
                      [
                        {
                          value: "knee",
                          label: "膝盖敏感（替换深蹲/跑跳）",
                        },
                        {
                          value: "lower_back",
                          label: "腰背敏感（替换硬拉/卷腹）",
                        },
                        {
                          value: "shoulder_neck",
                          label: "肩颈敏感（替换过头推举）",
                        },
                      ] as const
                    ).map((chip) => {
                      const selected = activity.sensitivities.includes(
                        chip.value,
                      );
                      return (
                        <button
                          key={chip.value}
                          type="button"
                          onClick={() => toggleSensitivity(chip.value)}
                          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-all ${
                            selected
                              ? "border-[#9E65C6] bg-[#F4EEFA] text-[#6B3A91]"
                              : "border-[#E8DFD9] bg-[#F9F4F2] text-[#65615E] hover:bg-[#F2ECE8]"
                          }`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2.5 text-xs text-[#8E8883]">
                    提示：无论选择哪项，我们都会为你生成完整可执行的温和替代动作，绝不中断你的计划体验。
                  </p>
                </div>
              </div>
            )}

            {/* STEP 4: CONFIRM */}
            {currentStep.key === "confirm" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B]">
                    确认你的健康档案
                  </h1>
                  <p className="mt-1.5 text-sm text-[#65615E]">
                    核对以下信息后即可立即生成个性化评估报告，后续也可以随时回来修改并重新计算。
                  </p>
                </div>

                <div className="grid gap-3 rounded-[22px] bg-[#F9F4F2] p-5 sm:grid-cols-2">
                  <div>
                    <div className="text-xs text-[#8E8883]">目标方向</div>
                    <div className="mt-0.5 text-sm font-bold text-[#2D2C2B]">
                      {profile.goal === "lose_weight"
                        ? "温和减脂"
                        : profile.goal === "gain_muscle"
                          ? "稳步增肌"
                          : "维持状态"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#8E8883]">身体基线</div>
                    <div className="mt-0.5 text-sm font-bold text-[#2D2C2B] tabular-nums">
                      {Number.isFinite(liveMetrics.heightCm)
                        ? `${liveMetrics.heightCm.toFixed(1)} cm`
                        : "--"}{" "}
                      ·{" "}
                      {Number.isFinite(liveMetrics.weightKg)
                        ? `${liveMetrics.weightKg.toFixed(1)} kg`
                        : "--"}{" "}
                      →{" "}
                      {Number.isFinite(liveMetrics.targetWeightKg)
                        ? `${liveMetrics.targetWeightKg.toFixed(1)} kg`
                        : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#8E8883]">运动偏好</div>
                    <div className="mt-0.5 text-sm font-bold text-[#2D2C2B]">
                      {activity.workoutEnvironment === "home"
                        ? "居家"
                        : activity.workoutEnvironment === "gym"
                          ? "健身房"
                          : "户外"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#8E8883]">护关节保护</div>
                    <div className="mt-0.5 text-sm font-bold text-[#6B3A91]">
                      {activity.sensitivities.length > 0
                        ? `已开启 ${activity.sensitivities.length} 项部位替换`
                        : "常规标准方案"}
                    </div>
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-[#65615E]">
                    接收计划备份的邮箱（选填，不填也可立即查看报告）
                  </span>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-[18px] border border-[#E8DFD9] bg-[#F9F4F2] px-4 py-3 text-sm font-medium text-[#2D2C2B] placeholder:text-[#8E8883] focus:border-[#FF7E1D] focus:bg-white focus:outline-none"
                  />
                </label>

                <div className="flex items-start gap-2.5 rounded-[18px] bg-[#E7F7EE]/70 px-4 py-3 text-xs leading-relaxed text-[#01753A]">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    提交后将免费展示你的 BMI 区间、安全目标与基础代谢；如需查看每日热量缺口、逐周曲线与
                    7 天护关节动作表，可在结果页通过微信支付、支付宝或信用卡模拟解锁。
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Step Footer Controls */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#F2ECE8] pt-6">
          <button
            type="button"
            disabled={stepIndex === 0 || saving || submitting}
            onClick={() => {
              setDirection(-1);
              setStepIndex((i) => Math.max(0, i - 1));
              setFormError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFD9] bg-white px-5 py-3 text-sm font-semibold text-[#65615E] transition-colors hover:bg-[#F2ECE8] hover:text-[#2D2C2B] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            上一步
          </button>

          {stepIndex < STEPS.length - 1 ? (
            <button
              type="button"
              disabled={saving}
              onClick={handleNextStep}
              className="inline-flex items-center gap-2 rounded-full bg-[#0061EF] px-7 py-3 text-sm font-semibold text-white transition-all hover:bg-[#0052CC] active:scale-[0.98] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  保存并继续
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting || saving}
              onClick={handleSubmitAll}
              className="inline-flex items-center gap-2 rounded-full bg-[#0061EF] px-8 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#0052CC] active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  正在计算专属方案...
                </>
              ) : (
                <>
                  生成我的专属计划
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Floating Instant Undo Bar (No confirmation dialog) */}
      <AnimatePresence>
        {undoAction && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-4 rounded-full bg-[#2D2C2B] px-5 py-3 text-sm text-white shadow-xl"
          >
            <span className="truncate font-medium">{undoAction.label}</span>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF7E1D] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#E86B0D]"
            >
              <Undo2 className="h-3.5 w-3.5" />
              撤销
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Confirmation Modal ONLY for "清空重来" with Safe Option as Default */}
      <AnimatePresence>
        {resetModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !resetting && setResetModalOpen(false)}
              className="fixed inset-0 bg-[#2D2C2B]/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-sm rounded-[28px] bg-white p-6 hs-card-shadow-lg"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF4E5] text-[#E58A2B]">
                <Trash2 className="h-5 w-5" />
              </div>
              <h2
                id="reset-modal-title"
                className="mt-4 text-xl font-bold text-[#2D2C2B]"
              >
                要清空当前进度重新开始吗？
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#65615E]">
                这将为你创建一个全新的测评会话，当前表单的填写记录不会被带入新会话。
              </p>
              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  autoFocus
                  disabled={resetting}
                  onClick={() => setResetModalOpen(false)}
                  className="rounded-full bg-[#2D2C2B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#444240]"
                >
                  保留当前进度
                </button>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={handleConfirmReset}
                  className="rounded-full border border-[#E8DFD9] bg-white px-5 py-2.5 text-sm font-semibold text-[#B83B37] transition-colors hover:bg-[#FFF0F0]"
                >
                  {resetting ? "正在重置..." : "确认清空重来"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
