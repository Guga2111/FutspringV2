ALTER TABLE pelada_seasons
    ADD COLUMN highlight_photos jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(highlight_photos) = 'array');
