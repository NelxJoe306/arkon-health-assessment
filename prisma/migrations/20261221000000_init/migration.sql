-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "StepKey" AS ENUM ('profile', 'body_metrics', 'activity_safety', 'confirm');

-- CreateEnum
CREATE TYPE "SafetyStatus" AS ENUM ('NORMAL', 'CAUTION');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PlanCode" AS ENUM ('trial_1w', 'monthly_4w', 'quarterly_12w');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('wechat', 'alipay', 'credit_card');

-- CreateEnum
CREATE TYPE "PaymentEventStatus" AS ENUM ('SUCCEEDED', 'FAILED');

-- CreateTable: users
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable: assessment_sessions (intentionally no draft_payload column)
CREATE TABLE "assessment_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "current_step" "StepKey" NOT NULL DEFAULT 'profile',
    "latest_assessment_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assessment_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable: assessment_step_responses
CREATE TABLE "assessment_step_responses" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "step_key" "StepKey" NOT NULL,
    "payload" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "client_seq" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assessment_step_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable: health_assessments (1:N immutable snapshots)
CREATE TABLE "health_assessments" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "algorithm_version" VARCHAR(32) NOT NULL,
    "input_hash" VARCHAR(64) NOT NULL,
    "safety_status" "SafetyStatus" NOT NULL,
    "input_snapshot" JSONB NOT NULL,
    "result_payload" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "health_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable: subscriptions (1:N lifecycle history)
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "plan_code" "PlanCode" NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable: payment_events
CREATE TABLE "payment_events" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "subscription_id" UUID,
    "idempotency_key" VARCHAR(128) NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "plan_code" "PlanCode" NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "currency" VARCHAR(8) NOT NULL DEFAULT 'CNY',
    "status" "PaymentEventStatus" NOT NULL DEFAULT 'SUCCEEDED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_assessment_sessions_user" ON "assessment_sessions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "uniq_session_step_key" ON "assessment_step_responses"("session_id", "step_key");

-- CreateIndex
CREATE INDEX "idx_health_assessments_session_created" ON "health_assessments"("session_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_health_assessments_session_hash" ON "health_assessments"("session_id", "input_hash");

-- CreateIndex
CREATE INDEX "idx_subscriptions_user_status_expires" ON "subscriptions"("user_id", "status", "expires_at");

-- PostgreSQL partial unique index: at most one ACTIVE subscription per user
CREATE UNIQUE INDEX uniq_active_sub_per_user ON subscriptions(user_id) WHERE status = 'ACTIVE';

-- CreateIndex
CREATE UNIQUE INDEX "payment_events_idempotency_key_key" ON "payment_events"("idempotency_key");

-- CreateIndex
CREATE INDEX "idx_payment_events_session" ON "payment_events"("session_id");

-- AddForeignKey
ALTER TABLE "assessment_sessions" ADD CONSTRAINT "assessment_sessions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_step_responses" ADD CONSTRAINT "assessment_step_responses_session_id_fkey"
    FOREIGN KEY ("session_id") REFERENCES "assessment_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_assessments" ADD CONSTRAINT "health_assessments_session_id_fkey"
    FOREIGN KEY ("session_id") REFERENCES "assessment_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_sessions" ADD CONSTRAINT "assessment_sessions_latest_assessment_id_fkey"
    FOREIGN KEY ("latest_assessment_id") REFERENCES "health_assessments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_session_id_fkey"
    FOREIGN KEY ("session_id") REFERENCES "assessment_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_subscription_id_fkey"
    FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
