-- SQL equivalente al esquema Prisma (PostgreSQL). Úsalo si prefieres no correr Prisma Migrate.

-- CreateEnum
CREATE TYPE "Choice" AS ENUM ('SI', 'NO');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('PAGE_OPENED', 'PHONE_CHECK_ATTEMPT', 'ACCESS_BLOCKED', 'CHOICE_SELECTED', 'PHONE_DRAFT_UPDATED', 'PHONE_SUBMITTED', 'WHATSAPP_CLICKED');

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip" TEXT NOT NULL,
    "user_agent" TEXT,
    "attempts_used" INTEGER NOT NULL DEFAULT 0,
    "is_blocked" BOOLEAN NOT NULL DEFAULT false,
    "is_unlocked" BOOLEAN NOT NULL DEFAULT false,
    "unlocked_at" TIMESTAMP(3),
    "chosen_option" "Choice",
    "locked_option" "Choice",
    "choice_at" TIMESTAMP(3),

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attempts" (
    "id" SERIAL NOT NULL,
    "session_id" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "phone_tried" VARCHAR(16) NOT NULL,
    "success" BOOLEAN NOT NULL,
    "distance" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "responses" (
    "id" SERIAL NOT NULL,
    "session_id" TEXT NOT NULL,
    "choice" "Choice" NOT NULL,
    "partial_phone" VARCHAR(16) NOT NULL DEFAULT '',
    "phone" VARCHAR(16),
    "is_submitted" BOOLEAN NOT NULL DEFAULT false,
    "submitted_at" TIMESTAMP(3),
    "draft_seq" BIGINT NOT NULL DEFAULT 0,
    "email_sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" SERIAL NOT NULL,
    "session_id" TEXT NOT NULL,
    "event_type" "EventType" NOT NULL,
    "ip" TEXT NOT NULL,
    "user_agent" TEXT,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "attempts_ip_success_created_at_idx" ON "attempts"("ip", "success", "created_at");

-- CreateIndex
CREATE INDEX "attempts_session_id_idx" ON "attempts"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "responses_session_id_key" ON "responses"("session_id");

-- CreateIndex
CREATE INDEX "activity_logs_session_id_created_at_idx" ON "activity_logs"("session_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_event_type_created_at_idx" ON "activity_logs"("event_type", "created_at");

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "responses" ADD CONSTRAINT "responses_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "admin_attempts" (
    "id" SERIAL NOT NULL,
    "ip" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_attempts_ip_success_created_at_idx" ON "admin_attempts"("ip", "success", "created_at");
