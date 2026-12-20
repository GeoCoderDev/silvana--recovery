-- Solo si YA creaste las tablas con sql/schema.sql antes del visualizador: ejecuta esto una vez.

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
a