-- CreateTable
CREATE TABLE "foundation_meta" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "foundation_meta_pkey" PRIMARY KEY ("id")
);

-- Seed singleton row for foundation
INSERT INTO "foundation_meta" ("id", "updated_at") VALUES ('singleton', CURRENT_TIMESTAMP);
