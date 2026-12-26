package com.futspring.backend;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.FlywayException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.awaitility.Awaitility.await;

// Runs data-changing migrations against rows shaped like production's. Skipped when Docker isn't available.
@Testcontainers(disabledWithoutDocker = true)
class MigrationDataTest {

    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:17-alpine");

    @BeforeEach
    void cleanDatabase() {
        flyway(null).clean();
    }

    @Test
    void v30_defaultsExistingPeladasAndPreservesClosedSeasonAwardRows() throws SQLException {
        flyway("29").migrate();
        seedSeasonPeladas();
        execute("""
                INSERT INTO pelada_seasons (id,pelada_id,starts_on,ends_before,closed_at)
                    VALUES (1,1,'2025-01-01','2026-01-01','2026-01-01 03:00');
                INSERT INTO dailies (id,pelada_id,season_id,daily_date,daily_time,status,is_finished,created_at)
                    VALUES (1,1,1,'2025-12-28','20:00','FINISHED',true,'2025-12-01 00:00');
                INSERT INTO daily_awards (id,daily_id) VALUES (1,1);
                INSERT INTO daily_award_puskas (daily_award_id,user_id) VALUES (1,1);
                """);
        String history = sportingHistory();
        String winners = scalar("SELECT row_to_json(w)::text FROM daily_award_puskas w");
        String season = scalar("SELECT row_to_json(s)::text FROM pelada_seasons s");

        flyway("30").migrate();
        assertThat(scalar("SELECT string_agg(award_mask::text, ',' ORDER BY id) FROM peladas")).isEqualTo("3,3,3");
        assertDatabaseConstraint("UPDATE peladas SET award_mask = 256 WHERE id = 1",
                "23514", "ck_peladas_award_mask");
        execute("UPDATE peladas SET award_mask = 0 WHERE id = 1");

        assertThat(sportingHistory()).isEqualTo(history);
        assertThat(scalar("SELECT row_to_json(w)::text FROM daily_award_puskas w")).isEqualTo(winners);
        assertThat(scalar("SELECT row_to_json(s)::text FROM pelada_seasons s")).isEqualTo(season);
    }

    @Test
    void v31_preservesTheExistingCalendarAndSportingData() throws SQLException {
        flyway("30").migrate();
        seedSeasonPeladas();
        execute("""
                INSERT INTO pelada_seasons (id,pelada_id,starts_on,ends_before,closed_at)
                    VALUES (1,1,'2025-01-01','2026-01-01','2026-01-01 03:00+00');
                INSERT INTO dailies (id,pelada_id,season_id,daily_date,daily_time,status,is_finished,created_at)
                    VALUES (1,1,1,'2025-12-28','20:00','FINISHED',true,'2025-12-01 00:00');
                INSERT INTO daily_awards (id,daily_id) VALUES (1,1);
                INSERT INTO daily_award_puskas (daily_award_id,user_id) VALUES (1,1);
                """);
        String history = sportingHistory();
        String winners = scalar("SELECT row_to_json(w)::text FROM daily_award_puskas w");
        String season = scalar("SELECT to_jsonb(s)::text FROM pelada_seasons s");

        flyway("31").migrate();
        assertThat(scalar("SELECT count(*) FROM pelada_seasons WHERE summary IS NULL")).isEqualTo("1");
        assertThat(scalar("SELECT (to_jsonb(s) - 'summary')::text FROM pelada_seasons s")).isEqualTo(season);
        assertThat(sportingHistory()).isEqualTo(history);
        assertThat(scalar("SELECT row_to_json(w)::text FROM daily_award_puskas w")).isEqualTo(winners);
    }

    @Test
    void v32_preservesTheSnapshotAndScopesUniqueEditionNotices() throws SQLException {
        flyway("31").migrate();
        seedSeasonPeladas();
        execute("""
                INSERT INTO pelada_seasons (id,pelada_id,starts_on,ends_before,closed_at,summary)
                VALUES (1,1,'2025-01-01','2026-01-01','2026-01-01 03:00+00','{"sessions": 0}');
                INSERT INTO notifications (id,recipient_id,type,pelada_id,created_at,read_at)
                VALUES (100,1,'MEMBER_JOINED',1,now(),now());
                """);
        String season = scalar("SELECT to_jsonb(s)::text FROM pelada_seasons s");
        String notice = scalar("SELECT to_jsonb(n)::text FROM notifications n");

        flyway("32").migrate();
        assertThat(scalar("SELECT (to_jsonb(s) - 'published_at')::text FROM pelada_seasons s")).isEqualTo(season);
        assertThat(scalar("SELECT (to_jsonb(n) - 'season_id')::text FROM notifications n")).isEqualTo(notice);
        assertThat(scalar("SELECT count(*) FROM peladas WHERE lances_auto_publish AND lances_notify_members")).isEqualTo("3");

        String insert = """
                INSERT INTO notifications (recipient_id,type,pelada_id,season_id,created_at)
                VALUES (1,'LANCES_PUBLISHED',%d,1,now())
                """;
        assertDatabaseConstraint(insert.formatted(2), "23503", "fk_notifications_lances_edition");
        execute("UPDATE pelada_seasons SET published_at = now() WHERE id = 1");
        execute(insert.formatted(1));
        assertDatabaseConstraint(insert.formatted(1), "23505", "uq_notifications_lances_recipient");
    }

    @Test
    void v33_preservesPreviouslyPublishedEditions() throws SQLException {
        flyway("32").migrate();
        seedSeasonPeladas();
        execute("""
                INSERT INTO pelada_seasons (id,pelada_id,starts_on,ends_before,closed_at,summary,published_at)
                VALUES (1,1,'2025-01-01','2026-01-01','2026-01-01 03:00+00','{"sessions": 1}','2026-01-01 03:01+00')
                """);
        String edition = scalar("SELECT to_jsonb(s)::text FROM pelada_seasons s");

        flyway("33").migrate();
        assertThat(scalar("""
                SELECT (to_jsonb(s) - ARRAY['edition_title','cover_image','cover_x','cover_y','cover_zoom'])::text
                FROM pelada_seasons s
                """)).isEqualTo(edition);
        assertThat(scalar("""
                SELECT count(*) FROM pelada_seasons WHERE edition_title IS NULL AND cover_image IS NULL
                AND cover_x = 50 AND cover_y = 50 AND cover_zoom = 100
                """)).isEqualTo("1");
    }

    @Test
    void v34_defaultsExistingEditionsToAutomaticPhotos() throws SQLException {
        flyway("33").migrate();
        seedSeasonPeladas();
        execute("""
                INSERT INTO pelada_seasons (id,pelada_id,starts_on,ends_before,closed_at,summary,published_at,edition_title)
                VALUES (1,1,'2025-01-01','2026-01-01','2026-01-01 03:00+00','{"sessions": 1}','2026-01-01 03:01+00','Minha edição')
                """);
        String edition = scalar("SELECT to_jsonb(s)::text FROM pelada_seasons s");
        flyway("34").migrate();
        assertThat(scalar("SELECT (to_jsonb(s) - 'highlight_photos')::text FROM pelada_seasons s")).isEqualTo(edition);
        assertThat(scalar("SELECT highlight_photos::text FROM pelada_seasons")).isEqualTo("[]");
    }

    @Test
    void v26_backfillsLocalYearsAndPreservesSportingHistoryIncludingDuplicates() throws SQLException {
        flyway("25").migrate();
        seedSeasonPeladas();
        execute("""
                INSERT INTO dailies (id,pelada_id,daily_date,daily_time,status,is_finished,created_at)
                SELECT p.id, p.id,
                       (t.instant AT TIME ZONE p.time_zone)::date,
                       to_char(t.instant AT TIME ZONE p.time_zone, 'HH24:MI'),
                       'FINISHED', true, t.instant AT TIME ZONE 'UTC'
                FROM peladas p CROSS JOIN (VALUES (TIMESTAMPTZ '2026-01-01 01:00:00+00')) AS t(instant)
                WHERE p.id IN (1,2);
                INSERT INTO dailies (id,pelada_id,daily_date,daily_time,status,is_finished,created_at) VALUES
                    (3,1,'2025-12-31','17:00:00','FINISHED',true,'2026-01-01 01:00'),
                    (4,1,'2022-07-08','20:00','CANCELED',false,'2022-07-06 22:45');
                INSERT INTO teams (id,daily_id,name) VALUES (1,1,'A'),(2,1,'B');
                INSERT INTO matches (id,daily_id,team1_id,team2_id,team1score,team2score,winner_id)
                    VALUES (1,1,1,2,3,1,1);
                INSERT INTO player_match_stats (id,match_id,user_id,goals,assists) VALUES (1,1,1,3,0);
                INSERT INTO user_daily_stats (id,daily_id,user_id,goals,assists,matches_played,wins,won_session)
                    VALUES (1,1,1,3,0,1,1,true),(2,3,1,1,2,3,1,false);
                INSERT INTO rankings (id,pelada_id,user_id,goals,assists,matches_played,wins) VALUES (1,1,1,4,2,4,2);
                INSERT INTO stats (id,user_id,goals,assists,matches_played,wins,sessions_played,match_wins)
                    VALUES (1,1,4,2,4,1,2,2);
                INSERT INTO daily_awards (id,daily_id) VALUES (1,1),(2,3);
                """);
        String historicalData = sportingHistory();

        flyway("26").migrate();

        assertThat(sportingHistory()).isEqualTo(historicalData);
        assertThat(scalar("""
                SELECT string_agg(pelada_id || ':' || starts_on || '/' || ends_before, ',' ORDER BY pelada_id, starts_on)
                FROM pelada_seasons
                """)).isEqualTo("1:2022-01-01/2023-01-01,1:2025-01-01/2026-01-01,2:2026-01-01/2027-01-01");
        assertThat(scalar("""
                SELECT string_agg(d.id || ':' || d.daily_date || ':' || s.starts_on, ',' ORDER BY d.id)
                FROM dailies d JOIN pelada_seasons s ON (d.pelada_id, d.season_id) = (s.pelada_id, s.id)
                """)).isEqualTo("1:2025-12-31:2025-01-01,2:2026-01-01:2026-01-01,3:2025-12-31:2025-01-01,4:2022-07-08:2022-01-01");
        execute("UPDATE dailies SET daily_time = '17:00:00', champion_image = 'champion.png' WHERE id = 1");
        assertThat(scalar("SELECT count(*) FROM dailies WHERE legacy_duplicate")).isEqualTo("2");
        assertDatabaseConstraint(insertSeasonDaily(5, 1, "2025-12-31", "17:00"), "23P01", "ex_dailies_duplicate_slot");
        assertDatabaseConstraint("""
                UPDATE dailies SET daily_date = DATE '2026-01-01', daily_time = '10:00', pelada_id = 2,
                    season_id = NULL, legacy_duplicate = true WHERE id = 3
                """, "23P01", "ex_dailies_duplicate_slot");
        execute("DELETE FROM player_match_stats WHERE match_id = 1; DELETE FROM matches WHERE daily_id = 1;"
                + " DELETE FROM teams WHERE daily_id = 1; DELETE FROM user_daily_stats WHERE daily_id = 1;"
                + " DELETE FROM daily_awards WHERE daily_id = 1; DELETE FROM dailies WHERE id = 1;");
        assertDatabaseConstraint(insertSeasonDaily(5, 1, "2025-12-31", "17:00"), "23P01", "ex_dailies_duplicate_slot");
        execute("UPDATE dailies SET daily_time = '17:30' WHERE id = 3");
        execute(insertSeasonDaily(5, 1, "2025-12-31", "17:00"));
        assertThat(scalar("SELECT count(*) FROM dailies WHERE legacy_duplicate")).isEqualTo("0");
    }

    @Test
    void v26_backfillsScheduledSessionsEvenSeveralYearsInAdvance() throws SQLException {
        flyway("25").migrate();
        seedSeasonPeladas();
        execute("""
                INSERT INTO dailies (id,pelada_id,daily_date,daily_time,status,is_finished,created_at) VALUES
                    (1,1,'2026-12-31','19:00','FINISHED',true,'2026-12-01 00:00'),
                    (2,1,'2027-01-09','19:00','SCHEDULED',false,'2026-12-01 00:00'),
                    (3,1,'2029-04-07','19:00','SCHEDULED',false,'2026-12-01 00:00');
                """);
        flyway("26").migrate();
        String links = """
                SELECT string_agg(d.id || ':' || d.status || ':' || s.starts_on || '/' || s.ends_before || '#' || s.id,
                    ',' ORDER BY d.id)
                FROM dailies d JOIN pelada_seasons s ON (d.pelada_id, d.season_id) = (s.pelada_id, s.id)
                """;
        String before = scalar(links);
        assertThat(before).contains("1:FINISHED:2026-01-01/2027-01-01#", "2:SCHEDULED:2027-01-01/2028-01-01#",
                "3:SCHEDULED:2029-01-01/2030-01-01#");

        flyway("28").migrate();
        assertThat(scalar(links)).isEqualTo(before);
        assertThat(scalar("SELECT count(*) FROM pelada_seasons WHERE confirmed_renewal OR closed_at IS NOT NULL"))
                .isEqualTo("0");
    }

    @Test
    void v26_allowsGapsAndExplicitAssignmentButEnforcesTenantAndSlotBoundaries() throws SQLException {
        flyway("26").migrate();
        seedSeasonPeladas();
        assertThat(scalar("SELECT count(*) FROM pelada_seasons")).isEqualTo("0");

        execute("""
                INSERT INTO pelada_seasons (id,pelada_id,starts_on,ends_before) VALUES
                    (1,1,'2026-02-01','2026-03-01'),(2,1,'2026-03-01','2026-05-31'),
                    (3,1,'2026-08-01','2026-12-01'),(4,2,'2026-02-01','2026-03-01');
                """);
        assertDatabaseConstraint("""
                INSERT INTO pelada_seasons (id,pelada_id,starts_on,ends_before) VALUES (5,1,'2026-04-01','2026-07-01')
                """, "23P01", "ex_pelada_seasons_overlap");
        assertDatabaseConstraint("UPDATE pelada_seasons SET ends_before = starts_on WHERE id = 1",
                "23514", "ck_pelada_seasons_period");
        assertDatabaseConstraint("UPDATE pelada_seasons SET starts_on = '2026-04-01' WHERE id = 3",
                "23P01", "ex_pelada_seasons_overlap");
        execute(insertSeasonDaily(1, 1, "2026-07-01", "10:00"));
        assertThat(scalar("SELECT count(*) FROM dailies WHERE season_id IS NULL")).isEqualTo("1");
        execute("UPDATE dailies SET season_id = 3 WHERE id = 1");
        assertDatabaseConstraint("UPDATE dailies SET season_id = 4 WHERE id = 1", "23503", "fk_dailies_pelada_season");
        assertDatabaseConstraint("UPDATE dailies SET pelada_id = 2 WHERE id = 1", "23503", "fk_dailies_pelada_season");
        execute(insertSeasonDaily(2, 2, "2026-07-01", "10:00:00"));
        execute(insertSeasonDaily(3, 1, "2026-07-01", "10:00:01"));
        assertDatabaseConstraint("""
                INSERT INTO dailies (id,pelada_id,daily_date,daily_time,status,is_finished,created_at,legacy_duplicate)
                VALUES (4,1,'2026-07-01','10:00:00','SCHEDULED',false,now(),true)
                """, "23P01", "ex_dailies_duplicate_slot");
        assertDatabaseConstraint("UPDATE dailies SET daily_time = '10:00:00' WHERE id = 3",
                "23P01", "ex_dailies_duplicate_slot");
        assertDatabaseConstraint("DELETE FROM pelada_seasons WHERE id = 3", "23503", "fk_dailies_pelada_season");
        try (Connection c = connect(); Statement statement = c.createStatement()) {
            c.setAutoCommit(false);
            statement.execute("""
                    CREATE ROLE season_api_client NOLOGIN;
                    GRANT SELECT, UPDATE ON pelada_seasons TO season_api_client;
                    SET LOCAL ROLE season_api_client;
                    """);
            try (ResultSet rows = statement.executeQuery("SELECT count(*) FROM pelada_seasons")) {
                assertThat(rows.next()).isTrue();
                assertThat(rows.getInt(1)).isZero();
            }
            assertThat(statement.executeUpdate("UPDATE pelada_seasons SET ends_before = '2027-03-01'")).isZero();
            c.rollback();
        }
        execute("DELETE FROM dailies WHERE pelada_id = 2; DELETE FROM peladas WHERE id = 2;");
        assertThat(scalar("SELECT count(*) FROM pelada_seasons WHERE pelada_id = 2")).isEqualTo("0");
    }

    @Test
    void v26_onlyOneConcurrentWriterCanReserveTheSameSlot() throws Exception {
        flyway("26").migrate();
        seedSeasonPeladas();
        var ready = new CountDownLatch(1);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor();
             Connection first = connect(); Statement statement = first.createStatement()) {
            first.setAutoCommit(false);
            statement.execute(insertSeasonDaily(1, 1, "2026-07-01", "18:00"));
            var competing = pool.submit(() -> {
                try (Connection second = connect(); Statement write = second.createStatement()) {
                    write.setQueryTimeout(10);
                    ready.countDown();
                    write.execute(insertSeasonDaily(2, 1, "2026-07-01", "18:00:00"));
                    return "created";
                } catch (SQLException e) {
                    return e.getSQLState();
                }
            });
            try {
                assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
                await().atMost(5, TimeUnit.SECONDS).until(() -> "1".equals(scalar("""
                        SELECT count(*) FROM pg_stat_activity
                        WHERE cardinality(pg_blocking_pids(pid)) > 0 AND query LIKE 'INSERT INTO dailies%'
                        """)));
            } finally {
                first.commit();
            }
            assertThat(competing.get(10, TimeUnit.SECONDS)).isEqualTo("23P01");
        }
        assertThat(scalar("SELECT count(*) FROM dailies")).isEqualTo("1");
    }

    @Test
    void v25_backfillsTheUserPersistenceVersionWithoutChangingCredentials() throws SQLException {
        flyway("24").migrate();
        execute("INSERT INTO users(id,email,username,password,token_version,email_link_version) VALUES(1,'version@migration.test','Player','hash',7,3)");
        flyway(null).migrate();
        try (Connection c = connect(); Statement statement = c.createStatement();
             ResultSet rows = statement.executeQuery("SELECT row_version,password,token_version,email_link_version FROM users WHERE id=1")) {
            rows.next();
            assertThat(rows.getLong(1)).isZero();
            assertThat(rows.getString(2)).isEqualTo("hash");
            assertThat(rows.getInt(3)).isEqualTo(7);
            assertThat(rows.getInt(4)).isEqualTo(3);
        }
    }

    @Test
    void v12_isAdditiveAndProtectsFinancialHistoryFromPreviousBinaries() throws SQLException {
        flyway("11").migrate();
        execute("INSERT INTO users(id,email,username,password) VALUES(1,'finance@migration.test','Gestor','hash')");
        execute("INSERT INTO peladas(id,name,day_of_week,time_of_day,duration,auto_create_daily_enabled,number_of_teams,players_per_team,created_at,creator_id) VALUES(1,'Legada','SATURDAY','19:00',1,false,2,5,now(),1)");
        execute("INSERT INTO pelada_members(pelada_id,user_id) VALUES(1,1)");
        execute("INSERT INTO dailies(id,pelada_id,daily_date,daily_time,status,is_finished,created_at) VALUES(1,1,'2026-10-31','19:00','SCHEDULED',false,now())");
        flyway("14").migrate();
        try (Connection c = connect(); Statement statement = c.createStatement()) {
            try (ResultSet rows = statement.executeQuery("SELECT (SELECT count(*) FROM finance_lists),(SELECT count(*) FROM finance_movements),(SELECT count(*) FROM pelada_members)")) {
                rows.next(); assertThat(rows.getInt(1)).isZero(); assertThat(rows.getInt(2)).isZero(); assertThat(rows.getInt(3)).isEqualTo(1);
            }
        }
        execute("INSERT INTO finance_lists(id,pelada_id,name,classification,status,published_at,created_at,daily_id,daily_label) VALUES(1,1,'Diária','DAILY','CANCELED',now(),now(),1,'2026-10-31 19:00')");
        execute("INSERT INTO finance_managers(pelada_id,user_id) VALUES(1,1)");
        execute("DELETE FROM dailies WHERE id=1");
        try (Connection c = connect(); Statement statement = c.createStatement(); ResultSet rows = statement.executeQuery("SELECT daily_id,daily_label FROM finance_lists WHERE id=1")) {
            rows.next(); assertThat(rows.getObject(1)).isNull(); assertThat(rows.getString(2)).contains("2026-10-31");
        }
        execute("DELETE FROM pelada_members WHERE pelada_id=1 AND user_id=1");
        try (Connection c = connect(); Statement statement = c.createStatement(); ResultSet rows = statement.executeQuery("SELECT count(*) FROM finance_managers")) { rows.next(); assertThat(rows.getInt(1)).isZero(); }
        assertThatThrownBy(() -> execute("DELETE FROM peladas WHERE id=1")).isInstanceOf(SQLException.class).hasMessageContaining("financial history");
        // The old binary can still write unrelated sporting settings during the overlap window.
        execute("UPDATE peladas SET address='Campo novo' WHERE id=1");
    }

    @Test
    void v5_normalizesPortugueseDaysOfWeek() throws SQLException {
        flyway("4").migrate();
        execute("INSERT INTO users (id, email, username, password, stars) VALUES (1, 'a@a.com', 'a', 'x', 3)");
        String[] days = {"Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sabado", "Domingo", "sábado", "FRIDAY", "monday", "???"};
        for (int i = 0; i < days.length; i++) {
            execute("INSERT INTO peladas (id, name, day_of_week, time_of_day, duration, auto_create_daily_enabled, "
                    + "number_of_teams, players_per_team, created_at, creator_id) "
                    + "VALUES (" + (i + 1) + ", 'p', '" + days[i] + "', '18:00', 1, false, 2, 5, now(), 1)");
        }

        flyway(null).migrate();

        Map<Long, String> result = new LinkedHashMap<>();
        try (Connection c = connect(); Statement s = c.createStatement();
             ResultSet rs = s.executeQuery("SELECT id, day_of_week FROM peladas ORDER BY id")) {
            while (rs.next()) {
                result.put(rs.getLong(1), rs.getString(2));
            }
        }
        assertThat(result.values()).containsExactly(
                "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY", "SATURDAY",
                "FRIDAY", "MONDAY", "???");
    }

    @Test
    void v8_copiesSelfRatedStarsToEveryMembership() throws SQLException {
        flyway("7").migrate();
        execute("INSERT INTO users (id, email, username, password, stars) VALUES (1, 'a@a.com', 'a', 'x', 5), (2, 'b@b.com', 'b', 'x', 2)");
        for (int id = 1; id <= 2; id++) {
            execute("INSERT INTO peladas (id, name, day_of_week, time_of_day, duration, auto_create_daily_enabled, "
                    + "number_of_teams, players_per_team, created_at, creator_id) "
                    + "VALUES (" + id + ", 'p', 'FRIDAY', '18:00', 1, false, 2, 5, now(), 1)");
        }
        execute("INSERT INTO pelada_members (pelada_id, user_id) VALUES (1, 1), (1, 2), (2, 1)");

        flyway(null).migrate();

        Map<String, Integer> stars = new LinkedHashMap<>();
        try (Connection c = connect(); Statement s = c.createStatement();
             ResultSet rs = s.executeQuery("SELECT pelada_id, user_id, stars FROM pelada_player_stars ORDER BY pelada_id, user_id")) {
            while (rs.next()) {
                stars.put(rs.getLong(1) + "-" + rs.getLong(2), rs.getInt(3));
            }
        }
        assertThat(stars).containsExactly(Map.entry("1-1", 5), Map.entry("1-2", 2), Map.entry("2-1", 5));

        // The entity no longer writes users.stars: new users get the default
        execute("INSERT INTO users (id, email, username, password) VALUES (3, 'c@c.com', 'c', 'x')");
        try (Connection c = connect(); Statement s = c.createStatement();
             ResultSet rs = s.executeQuery("SELECT stars FROM users WHERE id = 3")) {
            rs.next();
            assertThat(rs.getInt(1)).isEqualTo(3);
        }
    }

    @Test
    void v9_backfillsConfirmedAtFromDailyCreatedAt() throws SQLException {
        flyway("8").migrate();
        execute("INSERT INTO users (id, email, username, password) VALUES (1, 'a@a.com', 'a', 'x'), (2, 'b@b.com', 'b', 'x')");
        execute("INSERT INTO peladas (id, name, day_of_week, time_of_day, duration, auto_create_daily_enabled, "
                + "number_of_teams, players_per_team, created_at, creator_id) VALUES (1, 'p', 'FRIDAY', '18:00', 1, false, 2, 5, now(), 1)");
        execute("INSERT INTO dailies (id, pelada_id, daily_date, daily_time, status, is_finished, created_at) VALUES "
                + "(1, 1, '2026-10-02', '18:00', 'FINISHED', true, '2026-09-28 10:00:00'), "
                + "(2, 1, '2026-10-09', '18:00', 'SCHEDULED', false, '2026-10-05 08:30:00')");
        execute("INSERT INTO daily_confirmed_players (daily_id, user_id) VALUES (1, 1), (1, 2), (2, 1)");

        flyway(null).migrate();

        try (Connection c = connect(); Statement s = c.createStatement();
             ResultSet rs = s.executeQuery("SELECT count(*) FROM daily_confirmed_players p JOIN dailies d ON d.id = p.daily_id "
                     + "WHERE p.confirmed_at = d.created_at")) {
            rs.next();
            assertThat(rs.getInt(1)).isEqualTo(3);
        }
        try (Connection c = connect(); Statement s = c.createStatement();
             ResultSet rs = s.executeQuery("SELECT time_zone, max_mensalistas FROM peladas WHERE id = 1")) {
            rs.next();
            assertThat(rs.getString(1)).isEqualTo("America/Sao_Paulo");
            assertThat(rs.getInt(2)).isZero();
        }

        // The previous API version inserts attendance without confirmed_at during a deploy
        execute("INSERT INTO daily_confirmed_players (daily_id, user_id) VALUES (2, 2)");
        try (Connection c = connect(); Statement s = c.createStatement();
             ResultSet rs = s.executeQuery("SELECT confirmed_at IS NOT NULL FROM daily_confirmed_players WHERE daily_id = 2 AND user_id = 2")) {
            rs.next();
            assertThat(rs.getBoolean(1)).isTrue();
        }
    }

    @Test
    void v4_dropsEmptyLegacyAwardColumns() throws SQLException {
        flyway("3").migrate();
        execute("ALTER TABLE daily_awards ADD COLUMN puskas_winner_id bigint, ADD COLUMN wiltball_winner_id bigint");

        flyway(null).migrate();

        try (Connection c = connect(); Statement s = c.createStatement();
             ResultSet rs = s.executeQuery("SELECT count(*) FROM information_schema.columns "
                     + "WHERE table_name = 'daily_awards' AND column_name LIKE '%winner_id'")) {
            rs.next();
            assertThat(rs.getInt(1)).isZero();
        }
    }

    @Test
    void v4_refusesToDropLegacyColumnsWithValues() throws SQLException {
        flyway("3").migrate();
        execute("ALTER TABLE daily_awards ADD COLUMN puskas_winner_id bigint");
        execute("INSERT INTO users (id, email, username, password, stars) VALUES (1, 'a@a.com', 'a', 'x', 3)");
        execute("INSERT INTO peladas (id, name, day_of_week, time_of_day, duration, auto_create_daily_enabled, "
                + "number_of_teams, players_per_team, created_at, creator_id) VALUES (1, 'p', 'FRIDAY', '18:00', 1, false, 2, 5, now(), 1)");
        execute("INSERT INTO dailies (id, pelada_id, daily_date, daily_time, status, is_finished, created_at) "
                + "VALUES (1, 1, current_date, '18:00', 'FINISHED', true, now())");
        execute("INSERT INTO daily_awards (id, daily_id, puskas_winner_id) VALUES (1, 1, 1)");

        assertThatThrownBy(() -> flyway(null).migrate()).isInstanceOf(FlywayException.class);
    }

    @Test
    void v11_preservesExistingMembershipSportingHistoryAndLegacyNotifications() throws SQLException {
        flyway("10").migrate();
        execute("INSERT INTO users(id,email,username,password) VALUES(1,'legacy@test.com','Legacy','hash')");
        execute("INSERT INTO peladas(id,name,day_of_week,time_of_day,duration,auto_create_daily_enabled,number_of_teams,players_per_team,created_at,creator_id) "
                + "VALUES(1,'Existing','SATURDAY','19:00',1,false,2,5,now(),1)");
        execute("INSERT INTO pelada_members(pelada_id,user_id) VALUES(1,1)");
        execute("INSERT INTO dailies(id,pelada_id,daily_date,daily_time,status,is_finished,created_at) VALUES(1,1,current_date,'19:00','FINISHED',true,now())");
        execute("INSERT INTO user_daily_stats(id,daily_id,user_id,goals,assists,matches_played,wins,won_session) VALUES(1,1,1,2,1,3,2,true)");
        execute("INSERT INTO notifications(id,recipient_id,type,pelada_id,created_at) VALUES(1,1,'ADDED_TO_PELADA',1,now())");
        flyway(null).migrate();
        try (Connection c = connect(); Statement st = c.createStatement(); ResultSet rs = st.executeQuery("""
                SELECT s.goals, s.assists, s.matches_played, n.type, n.invitation_id
                FROM user_daily_stats s JOIN pelada_members m ON m.user_id=s.user_id
                JOIN notifications n ON n.recipient_id=m.user_id
                """)) {
            assertThat(rs.next()).isTrue();
            assertThat(rs.getInt(1)).isEqualTo(2); assertThat(rs.getInt(2)).isEqualTo(1); assertThat(rs.getInt(3)).isEqualTo(3);
            assertThat(rs.getString(4)).isEqualTo("ADDED_TO_PELADA"); assertThat(rs.getObject(5)).isNull();
        }
        try (Connection c = connect(); Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT count(*) FROM pelada_link_blocks")) {
            rs.next(); assertThat(rs.getInt(1)).isZero();
        }
    }

    @Test
    void v15_makesCurrentAdminsAndCreatorsResponsaveis() throws SQLException {
        flyway("14").migrate();
        execute("INSERT INTO users(id,email,username,password) VALUES(1,'criador@migration.test','Criador','hash'),(2,'admin@migration.test','Admin','hash'),(3,'resp@migration.test','Resp','hash'),(4,'membro@migration.test','Membro','hash'),(5,'ex@migration.test','ExAdmin','hash')");
        execute("INSERT INTO peladas(id,name,day_of_week,time_of_day,duration,auto_create_daily_enabled,number_of_teams,players_per_team,created_at,creator_id) VALUES(1,'Legada','SATURDAY','19:00',1,false,2,5,now(),1)");
        execute("INSERT INTO pelada_members(pelada_id,user_id) VALUES(1,1),(1,2),(1,3),(1,4)");
        // an admin row without membership (legacy leftover) is skipped: finance_managers references the membership
        execute("INSERT INTO pelada_admins(pelada_id,user_id) VALUES(1,1),(1,2),(1,5)");
        execute("INSERT INTO finance_managers(pelada_id,user_id) VALUES(1,1),(1,3)");
        flyway(null).migrate();
        try (Connection c = connect(); Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT string_agg(user_id::text, ',' ORDER BY user_id) FROM finance_managers WHERE pelada_id=1")) {
            rs.next(); assertThat(rs.getString(1)).isEqualTo("1,2,3");
        }
    }

    @Test
    void v18_keepsTheMeaningOfExistingPreferences_andAddsPushSubscriptions() throws SQLException {
        flyway("17").migrate();
        execute("INSERT INTO users(id,email,username,password) VALUES(1,'pref@migration.test','Pref','hash')");
        execute("INSERT INTO notification_preferences(user_id,category,email_enabled) VALUES(1,'ATTENDANCE',false),(1,'AWARDS',true)");
        flyway(null).migrate();
        try (Connection c = connect(); Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT category, email_enabled, push_enabled FROM notification_preferences ORDER BY category")) {
            // the e-mail choice is the same and push stays at the category's default (null)
            rs.next(); assertThat(rs.getString(1)).isEqualTo("ATTENDANCE"); assertThat(rs.getBoolean(2)).isFalse();
            rs.getBoolean(3); assertThat(rs.wasNull()).isTrue();
            rs.next(); assertThat(rs.getString(1)).isEqualTo("AWARDS"); assertThat(rs.getBoolean(2)).isTrue();
            rs.getBoolean(3); assertThat(rs.wasNull()).isTrue();
        }
        execute("INSERT INTO push_subscriptions(user_id,endpoint,p256dh,auth,created_at) VALUES(1,'https://fcm.googleapis.com/fcm/send/a','k','a',now())");
        assertThatThrownBy(() -> execute("INSERT INTO push_subscriptions(user_id,endpoint,p256dh,auth,created_at) VALUES(1,'https://fcm.googleapis.com/fcm/send/a','k2','a2',now())"))
                .isInstanceOf(SQLException.class).hasMessageContaining("uq_push_subscriptions_endpoint");
    }

    @Test
    void v19_givesEveryExistingPeladaA30DayTrial_andMarksTheirCreators() throws SQLException {
        flyway("18").migrate();
        execute("INSERT INTO users(id,email,username,password) VALUES(1,'criador@migration.test','Criador','hash'),(2,'membro@migration.test','Membro','hash')");
        execute("INSERT INTO peladas(id,name,day_of_week,time_of_day,duration,auto_create_daily_enabled,number_of_teams,players_per_team,created_at,creator_id) VALUES(1,'A','SATURDAY','19:00',1,false,2,5,now(),1),(2,'B','SUNDAY','19:00',1,false,2,5,now(),1)");
        execute("INSERT INTO pelada_members(pelada_id,user_id) VALUES(1,1),(1,2),(2,1)");
        flyway(null).migrate();
        try (Connection c = connect(); Statement st = c.createStatement()) {
            try (ResultSet rs = st.executeQuery("SELECT pelada_id, kind, valid_until BETWEEN now() + INTERVAL '30 days' - INTERVAL '1 minute' AND now() + INTERVAL '30 days', founder FROM pelada_subscriptions ORDER BY pelada_id")) {
                for (int id = 1; id <= 2; id++) {
                    rs.next(); assertThat(rs.getLong(1)).isEqualTo(id); assertThat(rs.getString(2)).isEqualTo("TRIAL");
                    assertThat(rs.getBoolean(3)).isTrue(); assertThat(rs.getBoolean(4)).isFalse();
                }
                assertThat(rs.next()).isFalse();
            }
            try (ResultSet rs = st.executeQuery("SELECT count(*) FROM subscription_events WHERE type = 'CREATED' AND actor_id IS NULL AND kind_after = 'TRIAL'")) {
                rs.next(); assertThat(rs.getInt(1)).isEqualTo(2);
            }
            // only creators used their trial; nobody is platform admin
            try (ResultSet rs = st.executeQuery("SELECT id, trial_used_at IS NOT NULL, platform_admin FROM users ORDER BY id")) {
                rs.next(); assertThat(rs.getBoolean(2)).isTrue(); assertThat(rs.getBoolean(3)).isFalse();
                rs.next(); assertThat(rs.getBoolean(2)).isFalse(); assertThat(rs.getBoolean(3)).isFalse();
            }
        }
        // one subscription per pelada, and a trial must end
        assertThatThrownBy(() -> execute("INSERT INTO pelada_subscriptions(pelada_id,kind,valid_until,created_at,updated_at) VALUES(1,'EXEMPT',null,now(),now())"))
                .isInstanceOf(SQLException.class).hasMessageContaining("uq_pelada_subscriptions_pelada");
        execute("DELETE FROM pelada_subscriptions WHERE pelada_id = 2");
        assertThatThrownBy(() -> execute("INSERT INTO pelada_subscriptions(pelada_id,kind,valid_until,created_at,updated_at) VALUES(2,'TRIAL',null,now(),now())"))
                .isInstanceOf(SQLException.class).hasMessageContaining("ck_pelada_subscriptions_valid_until");
        // a payment outlives its pelada; the subscription and the history go with it
        execute("INSERT INTO subscription_payments(pelada_id,pelada_name,payer_id,payer_name,amount,paid_on,plan,period_start,period_end,recorded_by_id,created_at) VALUES(1,'A',1,'Criador',19.90,'2026-11-07','MONTHLY',now(),now() + INTERVAL '1 month',1,now())");
        execute("DELETE FROM pelada_members WHERE pelada_id = 1");
        execute("DELETE FROM peladas WHERE id = 1");
        try (Connection c = connect(); Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT (SELECT count(*) FROM pelada_subscriptions WHERE pelada_id = 1), (SELECT count(*) FROM subscription_events WHERE pelada_id = 1), (SELECT count(*) FROM subscription_payments WHERE pelada_id IS NULL AND pelada_name = 'A')")) {
            rs.next(); assertThat(rs.getInt(1)).isZero(); assertThat(rs.getInt(2)).isZero(); assertThat(rs.getInt(3)).isEqualTo(1);
        }
    }

    @Test
    void v20_copiesTheRegistrationInstant_andLeavesOlderAccountsNull() throws SQLException {
        flyway("19").migrate();
        execute("INSERT INTO users(id,email,username,password,terms_version,terms_accepted_at) VALUES(1,'novo@migration.test','Novo','hash','2026-11-06','2026-11-06T10:00:00Z'),(2,'antigo@migration.test','Antigo','hash',null,null)");
        flyway(null).migrate();
        try (Connection c = connect(); Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT created_at = TIMESTAMPTZ '2026-11-06T10:00:00Z', created_at IS NULL, updated_at IS NULL FROM users ORDER BY id")) {
            rs.next(); assertThat(rs.getBoolean(1)).isTrue(); assertThat(rs.getBoolean(3)).isTrue();
            rs.next(); assertThat(rs.getBoolean(2)).isTrue(); assertThat(rs.getBoolean(3)).isTrue();
        }
    }

    @Test
    void v21_keepsExistingRows_andAcceptsTheSubscriptionNotices() throws SQLException {
        flyway("20").migrate();
        execute("INSERT INTO users(id,email,username,password) VALUES(1,'aviso@migration.test','Aviso','hash')");
        execute("INSERT INTO peladas(id,name,day_of_week,time_of_day,duration,auto_create_daily_enabled,number_of_teams,players_per_team,created_at,creator_id) VALUES(1,'A','FRIDAY','18:00',1,false,2,5,now(),1)");
        execute("INSERT INTO notifications(recipient_id,type,pelada_id,created_at) VALUES(1,'MEMBER_JOINED',1,now())");
        execute("INSERT INTO notification_preferences(user_id,category,email_enabled) VALUES(1,'AWARDS',true)");
        flyway(null).migrate();
        try (Connection c = connect(); Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT type, valid_until IS NULL FROM notifications")) {
            rs.next(); assertThat(rs.getString(1)).isEqualTo("MEMBER_JOINED"); assertThat(rs.getBoolean(2)).isTrue();
        }
        execute("INSERT INTO notification_preferences(user_id,category,email_enabled) VALUES(1,'BILLING',false)");
        execute("INSERT INTO notifications(recipient_id,type,pelada_id,valid_until,created_at) VALUES(1,'SUBSCRIPTION_ENDING',1,'2026-12-08T02:59:59Z',now()),(1,'SUBSCRIPTION_PIX_CLAIMED',1,null,now())");
        // one notice per pelada, type and validity
        assertThatThrownBy(() -> execute("INSERT INTO notifications(recipient_id,type,pelada_id,valid_until,created_at) VALUES(1,'SUBSCRIPTION_ENDING',1,'2026-12-08T02:59:59Z',now())"))
                .isInstanceOf(SQLException.class).hasMessageContaining("uq_notifications_subscription");
        assertThatThrownBy(() -> execute("INSERT INTO notification_preferences(user_id,category,email_enabled) VALUES(1,'CHAT',true)"))
                .isInstanceOf(SQLException.class).hasMessageContaining("notification_preferences_category_check");
        assertThatThrownBy(() -> execute("INSERT INTO notifications(recipient_id,type,created_at) VALUES(1,'SUBSCRIPTION_LOCKED',now())"))
                .isInstanceOf(SQLException.class).hasMessageContaining("notifications_type_check");
    }

    @Test
    void v22_normalizesEmails_andRejectsOneDifferingOnlyByCase() throws SQLException {
        flyway("21").migrate();
        execute("INSERT INTO users(id,email,username,password) VALUES(1,' Ana@X.com','Ana','hash'),(2,'bruno@x.com','Bruno','hash')");
        flyway(null).migrate();
        try (Connection c = connect(); Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT email FROM users ORDER BY id")) {
            rs.next(); assertThat(rs.getString(1)).isEqualTo("ana@x.com");
            rs.next(); assertThat(rs.getString(1)).isEqualTo("bruno@x.com");
        }
        assertThatThrownBy(() -> execute("INSERT INTO users(id,email,username,password) VALUES(3,'ANA@X.COM','Outra','hash')"))
                .isInstanceOf(SQLException.class).hasMessageContaining("uq_users_email_lower");
    }

    @Test
    void v23_requiresVerificationForExistingAccountsAndRevokesOldSessions() throws SQLException {
        flyway("22").migrate();
        execute("INSERT INTO users(id,email,username,password,token_version) VALUES(1,'verify@migration.test','Verify','hash',4)");
        flyway(null).migrate();
        try(Connection c=connect(); Statement st=c.createStatement(); ResultSet rs=st.executeQuery(
                "SELECT token_version,email_verified_at,email_verification_hash FROM users WHERE id=1")) {
            assertThat(rs.next()).isTrue();
            assertThat(rs.getInt(1)).isEqualTo(5);
            assertThat(rs.getObject(2)).isNull();
            assertThat(rs.getObject(3)).isNull();
        }
        execute("INSERT INTO users(id,email,username,password) VALUES(2,'new@migration.test','New','hash')");
        try(Connection c=connect(); Statement st=c.createStatement(); ResultSet rs=st.executeQuery("SELECT email_verified_at FROM users WHERE id=2")) {
            assertThat(rs.next()).isTrue(); assertThat(rs.getObject(1)).isNull();
        }
    }

    @Test
    void v24_addsRevocableLinkVersionWithoutChangingVerificationOrSessions() throws SQLException {
        flyway("23").migrate();
        execute("INSERT INTO users(id,email,username,password,token_version,email_verified_at) VALUES(1,'links@migration.test','Links','hash',7,'2026-11-13T00:00:00Z')");
        flyway(null).migrate();
        try(Connection c=connect(); Statement st=c.createStatement(); ResultSet rs=st.executeQuery(
                "SELECT token_version,email_verified_at,email_link_version FROM users WHERE id=1")) {
            assertThat(rs.next()).isTrue();
            assertThat(rs.getInt(1)).isEqualTo(7);
            assertThat(rs.getObject(2)).isNotNull();
            assertThat(rs.getInt(3)).isZero();
        }
    }

    @Test
    void v27_preservesHistoricalSeasonsAndEnforcesOneCreationSeasonInItsYear() throws SQLException {
        flyway("26").migrate();
        seedSeasonPeladas();
        execute("""
                INSERT INTO pelada_seasons (id, pelada_id, starts_on, ends_before)
                VALUES (101, 1, '2025-01-01', '2026-01-01')
                """);
        flyway(null).migrate();
        try (Connection c = connect(); Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT id, starts_on, ends_before, first_season FROM pelada_seasons")) {
            assertThat(rs.next()).isTrue();
            assertThat(rs.getLong("id")).isEqualTo(101);
            assertThat(rs.getString("starts_on")).isEqualTo("2025-01-01");
            assertThat(rs.getString("ends_before")).isEqualTo("2026-01-01");
            assertThat(rs.getBoolean("first_season")).isFalse();
            assertThat(rs.next()).isFalse();
        }
        execute("""
                INSERT INTO pelada_seasons (pelada_id, starts_on, ends_before, first_season)
                VALUES (1, '2026-12-31', '2027-01-01', true)
                """);
        assertThatThrownBy(() -> execute("""
                INSERT INTO pelada_seasons (pelada_id, starts_on, ends_before, first_season)
                VALUES (1, '2027-01-01', '2028-01-01', true)
                """)).isInstanceOf(SQLException.class).hasMessageContaining("uq_pelada_first_season");
        assertThatThrownBy(() -> execute("""
                UPDATE pelada_seasons SET ends_before = '2027-01-02' WHERE pelada_id = 1 AND first_season
                """)).isInstanceOf(SQLException.class).hasMessageContaining("ck_pelada_first_season_year");
    }

    private static Flyway flyway(String target) {
        var config = Flyway.configure()
                .dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .cleanDisabled(false);
        if (target != null) {
            config.target(target);
        }
        return config.load();
    }

    private static void seedSeasonPeladas() throws SQLException {
        execute("""
                INSERT INTO users (id,email,username,password) VALUES (1,'seasons@migration.test','Player','hash');
                INSERT INTO peladas (id,name,day_of_week,time_of_day,duration,auto_create_daily_enabled,
                    number_of_teams,players_per_team,created_at,creator_id,time_zone) VALUES
                    (1,'West','SATURDAY','19:00',1,false,2,5,now(),1,'America/Los_Angeles'),
                    (2,'East','SUNDAY','10:00',1,false,2,5,now(),1,'Asia/Tokyo'),
                    (3,'Empty','SUNDAY','19:00',1,false,2,5,now(),1,'America/Recife');
                """);
    }

    private static String insertSeasonDaily(int id, int peladaId, String date, String time) {
        return """
                INSERT INTO dailies (id,pelada_id,daily_date,daily_time,status,is_finished,created_at)
                VALUES (%d,%d,'%s','%s','SCHEDULED',false,now())
                """.formatted(id, peladaId, date, time);
    }

    private static String sportingHistory() throws SQLException {
        return scalar("""
                SELECT jsonb_build_array(
                    (SELECT jsonb_agg(to_jsonb(d) - ARRAY['season_id','legacy_duplicate'] ORDER BY id) FROM dailies d),
                    (SELECT jsonb_agg(to_jsonb(m) ORDER BY id) FROM matches m),
                    (SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM player_match_stats p),
                    (SELECT jsonb_agg(to_jsonb(s) ORDER BY id) FROM user_daily_stats s),
                    (SELECT jsonb_agg(to_jsonb(r) ORDER BY id) FROM rankings r),
                    (SELECT jsonb_agg(to_jsonb(s) ORDER BY id) FROM stats s),
                    (SELECT jsonb_agg(to_jsonb(a) ORDER BY id) FROM daily_awards a)
                )
                """);
    }

    private static String scalar(String sql) throws SQLException {
        try (Connection c = connect(); Statement s = c.createStatement(); ResultSet rows = s.executeQuery(sql)) {
            assertThat(rows.next()).isTrue();
            return rows.getString(1);
        }
    }

    private static void assertDatabaseConstraint(String sql, String sqlState, String constraint) {
        assertThatThrownBy(() -> execute(sql)).isInstanceOfSatisfying(SQLException.class, ex -> {
            assertThat(ex.getSQLState()).isEqualTo(sqlState);
            assertThat(ex.getMessage()).contains(constraint);
        });
    }

    private static Connection connect() throws SQLException {
        return DriverManager.getConnection(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
    }

    private static void execute(String sql) throws SQLException {
        try (Connection c = connect(); Statement s = c.createStatement()) {
            s.execute(sql);
        }
    }
}
