ALTER TABLE pelada_seasons
    ADD COLUMN first_season BOOLEAN NOT NULL DEFAULT false,
    ADD CONSTRAINT ck_pelada_first_season_year CHECK (
        NOT first_season OR ends_before <= make_date(extract(YEAR FROM starts_on)::INTEGER + 1, 1, 1)
    );

CREATE UNIQUE INDEX uq_pelada_first_season ON pelada_seasons (pelada_id) WHERE first_season;
