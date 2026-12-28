ALTER TABLE peladas
    ADD COLUMN lances_auto_publish BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN lances_notify_members BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE pelada_seasons ADD COLUMN published_at TIMESTAMPTZ;
ALTER TABLE pelada_seasons ADD CONSTRAINT ck_lances_publication_has_summary
    CHECK (published_at IS NULL OR (summary IS NOT NULL AND closed_at IS NOT NULL));
CREATE INDEX ix_lances_unpublished ON pelada_seasons (pelada_id)
    WHERE published_at IS NULL AND summary IS NOT NULL;

ALTER TABLE notifications ADD COLUMN season_id BIGINT;
ALTER TABLE notifications ADD CONSTRAINT fk_notifications_lances_edition
    FOREIGN KEY (pelada_id, season_id) REFERENCES pelada_seasons (pelada_id, id) ON DELETE CASCADE;
ALTER TABLE notifications ADD CONSTRAINT ck_notifications_lances_reference
    CHECK (CASE WHEN type = 'LANCES_PUBLISHED' THEN pelada_id IS NOT NULL AND season_id IS NOT NULL
                ELSE season_id IS NULL END);
CREATE UNIQUE INDEX uq_notifications_lances_recipient ON notifications (season_id, recipient_id)
    WHERE season_id IS NOT NULL;

ALTER TABLE notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check CHECK (type IN (
    'DIARISTA_BUMPED', 'SESSION_CANCELED', 'ATTENDANCE_REMOVED_BY_ADMIN', 'ATTENDANCE_CONFIRMED_BY_ADMIN',
    'SESSION_REMINDER', 'SESSION_CREATED', 'DIARISTA_WINDOW_OPEN', 'TEAMS_SORTED', 'SESSION_FINISHED',
    'ADDED_TO_PELADA', 'REMOVED_FROM_PELADA', 'ADMIN_GRANTED', 'ADMIN_REVOKED', 'MENSALISTA_GRANTED',
    'MENSALISTA_REVOKED', 'PELADA_TRANSFERRED', 'AWARD_WON', 'PELADA_INVITATION', 'MEMBER_JOINED',
    'SUBSCRIPTION_ENDING', 'SUBSCRIPTION_PAST_DUE', 'SUBSCRIPTION_PIX_CLAIMED', 'LANCES_PUBLISHED'));
