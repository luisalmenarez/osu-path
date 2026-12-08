-- The players' daily history and who the cron follows (docs/decisions.md, osu!path 030).
-- AlmeisZ's seed comes in the next migration.
-- CreateTable
CREATE TABLE "player_snapshots" (
    "user_id" INTEGER NOT NULL,
    "day" DATE NOT NULL,
    "pp" DOUBLE PRECISION,
    "global_rank" INTEGER,
    "country_rank" INTEGER,
    "accuracy" DOUBLE PRECISION,
    "play_count" INTEGER,
    "best_pp" DOUBLE PRECISION,
    "best_beatmap_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "player_snapshots_pkey" PRIMARY KEY ("user_id","day")
);

-- CreateTable
CREATE TABLE "tracked_players" (
    "user_id" INTEGER NOT NULL,
    "username" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tracked_players_pkey" PRIMARY KEY ("user_id")
);

-- Only the server, through its own connection, reads or writes them: RLS on, no policies.
ALTER TABLE "player_snapshots" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tracked_players" ENABLE ROW LEVEL SECURITY;
