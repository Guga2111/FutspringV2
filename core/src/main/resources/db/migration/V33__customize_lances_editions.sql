ALTER TABLE pelada_seasons
    ADD COLUMN edition_title varchar(32),
    ADD COLUMN cover_image varchar(255),
    ADD COLUMN cover_x integer NOT NULL DEFAULT 50 CHECK (cover_x BETWEEN 0 AND 100),
    ADD COLUMN cover_y integer NOT NULL DEFAULT 50 CHECK (cover_y BETWEEN 0 AND 100),
    ADD COLUMN cover_zoom integer NOT NULL DEFAULT 100 CHECK (cover_zoom BETWEEN 100 AND 300);

CREATE UNIQUE INDEX pelada_seasons_cover_image_idx ON pelada_seasons (cover_image) WHERE cover_image IS NOT NULL;
