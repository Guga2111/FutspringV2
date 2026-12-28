ALTER TABLE pelada_seasons
    ADD COLUMN closed_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN period_revision INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN confirmed_renewal BOOLEAN NOT NULL DEFAULT false,
    ADD CONSTRAINT ck_pelada_seasons_period_revision CHECK (period_revision >= 0),
    ADD CONSTRAINT ck_pelada_seasons_confirmed_renewal CHECK (NOT confirmed_renewal OR NOT first_season);

CREATE INDEX ix_pelada_seasons_latest ON pelada_seasons (pelada_id, starts_on DESC);
CREATE INDEX ix_pelada_seasons_unclosed ON pelada_seasons (ends_before, pelada_id) WHERE closed_at IS NULL;
