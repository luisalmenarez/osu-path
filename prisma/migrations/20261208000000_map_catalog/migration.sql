-- The map catalog: what the site measured, by mods, and the players' tops it is in
-- (docs/decisions.md, osu!path 019). The seed comes in the next migration.
-- CreateTable
CREATE TABLE "catalog_maps" (
    "beatmap_id" INTEGER NOT NULL,
    "mods" TEXT NOT NULL,
    "set_id" INTEGER NOT NULL,
    "version" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "artist" TEXT NOT NULL,
    "creator" TEXT,
    "stars" DOUBLE PRECISION NOT NULL,
    "aim" DOUBLE PRECISION NOT NULL,
    "speed" DOUBLE PRECISION NOT NULL,
    "bpm" DOUBLE PRECISION NOT NULL,
    "length" DOUBLE PRECISION NOT NULL,
    "tops" INTEGER NOT NULL DEFAULT 0,
    "pp" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "catalog_maps_pkey" PRIMARY KEY ("beatmap_id","mods")
);

-- CreateTable
CREATE TABLE "catalog_tops" (
    "beatmap_id" INTEGER NOT NULL,
    "mods" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "username" TEXT NOT NULL,
    "pp" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "catalog_tops_pkey" PRIMARY KEY ("beatmap_id","mods","user_id")
);

-- CreateIndex
CREATE INDEX "catalog_maps_set_id_idx" ON "catalog_maps"("set_id");

-- Only the server, through its own connection, reads or writes them: RLS on, no policies.
ALTER TABLE "catalog_maps" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "catalog_tops" ENABLE ROW LEVEL SECURITY;
