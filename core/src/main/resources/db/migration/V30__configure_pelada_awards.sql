ALTER TABLE peladas
    ADD COLUMN award_mask integer NOT NULL DEFAULT 3,
    ADD CONSTRAINT ck_peladas_award_mask CHECK (award_mask BETWEEN 0 AND 255);
