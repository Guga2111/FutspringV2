ALTER TABLE pelada_seasons ADD COLUMN summary JSONB;

CREATE INDEX ix_pelada_seasons_missing_summary ON pelada_seasons (ends_before, pelada_id)
    WHERE summary IS NULL;
