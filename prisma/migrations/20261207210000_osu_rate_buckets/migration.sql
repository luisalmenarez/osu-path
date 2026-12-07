-- The pace of the calls to osu!, shared by every server instance (docs/decisions.md, osu!path 016).
CREATE TABLE "osu_rate_buckets" (
    "name" TEXT NOT NULL,
    "tokens" DOUBLE PRECISION NOT NULL,
    "updated_ms" BIGINT NOT NULL,

    CONSTRAINT "osu_rate_buckets_pkey" PRIMARY KEY ("name")
);

-- Only the server, through its own connection, reads or writes it: RLS on, no policies.
ALTER TABLE "osu_rate_buckets" ENABLE ROW LEVEL SECURITY;
