-- The practice lists: the maps each player saved with "Practicar", by osu! ID (docs/decisions.md,
-- osu!path 033).
-- CreateEnum
CREATE TYPE "PracticeStatus" AS ENUM ('TO_PLAY', 'PLAYING', 'MASTERED');

-- CreateTable
CREATE TABLE "practice_maps" (
    "user_id" INTEGER NOT NULL,
    "beatmap_id" INTEGER NOT NULL,
    "mods" TEXT NOT NULL,
    "set_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "artist" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "status" "PracticeStatus",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "practice_maps_pkey" PRIMARY KEY ("user_id","beatmap_id","mods")
);


-- Only the server, through its own connection, reads or writes it: RLS on, no policies.
ALTER TABLE "practice_maps" ENABLE ROW LEVEL SECURITY;
