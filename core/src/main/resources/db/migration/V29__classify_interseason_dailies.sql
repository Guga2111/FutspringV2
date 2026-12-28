ALTER TABLE peladas ADD COLUMN interseason_policy VARCHAR(16) NOT NULL DEFAULT 'FRIENDLY'
    CONSTRAINT ck_peladas_interseason_policy CHECK (interseason_policy IN ('FRIENDLY', 'PRESEASON'));

ALTER TABLE dailies
    ADD COLUMN season_kind VARCHAR(16),
    ADD COLUMN preseason_after_id BIGINT,
    ADD CONSTRAINT fk_dailies_preseason_after
        FOREIGN KEY (pelada_id, preseason_after_id) REFERENCES pelada_seasons (pelada_id, id),
    ADD CONSTRAINT ck_dailies_season_assignment CHECK (
        (season_kind IS NULL AND preseason_after_id IS NULL)
        OR (season_kind IS NOT NULL AND season_kind = 'REGULAR' AND season_id IS NOT NULL AND preseason_after_id IS NULL)
        OR (season_kind IS NOT NULL AND season_kind = 'FRIENDLY' AND season_id IS NULL AND preseason_after_id IS NULL)
        OR (season_kind IS NOT NULL AND season_kind = 'PRESEASON' AND ((season_id IS NULL) <> (preseason_after_id IS NULL)))
    );

CREATE INDEX ix_dailies_preseason_after ON dailies (pelada_id, preseason_after_id)
    WHERE preseason_after_id IS NOT NULL;
