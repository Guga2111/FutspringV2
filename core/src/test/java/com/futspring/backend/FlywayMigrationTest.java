package com.futspring.backend;

import com.futspring.backend.domain.auth.JwtService;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.convention.TestBean;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.Statement;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Runs every migration on an empty Postgres and lets Hibernate validate the result against the entities.
// The context fails to start if a migration breaks or the schema drifts from an entity.
// Skipped when Docker isn't available.
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("prod") // no DataInitializer seed
@Testcontainers(disabledWithoutDocker = true)
class FlywayMigrationTest {

    // same major version as production (Supabase)
    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:17-alpine");

    @DynamicPropertySource
    static void postgres(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.flyway.enabled", () -> "true");
    }

    @Autowired
    private Flyway flyway;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private DataSource dataSource;

    @TestBean
    private Clock clock;

    static Clock clock() {
        return Clock.fixed(Instant.parse("2027-01-01T01:00:00Z"), ZoneOffset.UTC);
    }

    @Test
    void migrationsApplyOnEmptyDatabaseAndMatchEntities() {
        MigrationInfo[] applied = flyway.info().applied();

        assertThat(applied).isNotEmpty();
        assertThat(Arrays.stream(applied).map(m -> m.getVersion().getVersion()))
                .startsWith("1");
        assertThat(flyway.info().pending()).isEmpty();
    }

    // The H2 test schema never gets this partial index, so its existence is checked here
    @Test
    void scheduledNotificationsHaveTheirUniqueBackstop() {
        String definition = jdbcTemplate.queryForObject(
                "SELECT indexdef FROM pg_indexes WHERE indexname = 'uq_notifications_scheduled'", String.class);

        assertThat(definition)
                .startsWith("CREATE UNIQUE INDEX")
                .contains("(recipient_id, type, daily_id)")
                .contains("SESSION_REMINDER")
                .contains("DIARISTA_WINDOW_OPEN");
    }

    // V14: date filters of the finance history and cash statement
    @Test
    void financeHistoryFiltersHaveTheirIndexes() {
        assertThat(jdbcTemplate.queryForList(
                "SELECT indexdef FROM pg_indexes WHERE indexname IN ('ix_finance_audit_pelada_created', 'ix_finance_movements_pelada_effective')",
                String.class))
                .anySatisfy(d -> assertThat(d).contains("finance_audit").contains("(pelada_id, created_at DESC)"))
                .anySatisfy(d -> assertThat(d).contains("finance_movements").contains("(pelada_id, effective_date DESC)"));
    }

    @Test
    void creationUsesThePeladasLocalYearAndStoresAnInclusiveOneDaySeason() throws Exception {
        jdbcTemplate.execute("""
                INSERT INTO users (id,email,username,password,email_verified_at) VALUES
                    (201,'season@migration.test','Season','hash',now()),
                    (202,'member@migration.test','Member','hash',now()),
                    (203,'other@migration.test','Other','hash',now())
                """);
        String admin = "Bearer " + jwtService.generateToken(201L, "season@migration.test", 0);
        String member = "Bearer " + jwtService.generateToken(202L, "member@migration.test", 0);
        String otherAdmin = "Bearer " + jwtService.generateToken(203L, "other@migration.test", 0);
        String creation = """
                {"name":"Season test","dayOfWeek":"FRIDAY","timeOfDay":"20:30","duration":1.5,
                 "address":"Quadra A","reference":"Portão B","autoCreateDailyEnabled":true,
                 "numberOfTeams":3,"playersPerTeam":4,"maxMensalistas":6,
                 "timeZone":"America/Recife","firstSeasonEndsOn":"%s"}
                """;
        for (String invalidEnd : new String[]{"2026-12-30", "2027-01-01", "2026-12-32", "31/12/2026"}) {
            mockMvc.perform(post("/api/v1/peladas").header("Authorization", admin)
                            .contentType(MediaType.APPLICATION_JSON).content(creation.formatted(invalidEnd)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.firstSeasonEndsOn").exists());
        }
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM peladas WHERE creator_id = 201", Integer.class))
                .isZero();

        mockMvc.perform(post("/api/v1/peladas").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content(creation.formatted("2026-12-31")))
                .andExpect(status().isCreated());
        Long id = jdbcTemplate.queryForObject("SELECT id FROM peladas WHERE creator_id = 201", Long.class);
        assertThat(jdbcTemplate.queryForObject(
                "SELECT ends_before FROM pelada_seasons WHERE pelada_id = ? AND first_season", LocalDate.class, id))
                .isEqualTo(LocalDate.of(2027, 1, 1));
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id, user_id) VALUES (?, 202)", id);
        String detail = "/api/v1/peladas/" + id;
        mockMvc.perform(get(detail).header("Authorization", member))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstSeason.startsOn").value("2026-12-31"))
                .andExpect(jsonPath("$.firstSeason.endsOn").value("2026-12-31"))
                .andExpect(jsonPath("$.timeOfDay").value("20:30"))
                .andExpect(jsonPath("$.duration").value(1.5))
                .andExpect(jsonPath("$.address").value("Quadra A"))
                .andExpect(jsonPath("$.reference").value("Portão B"))
                .andExpect(jsonPath("$.autoCreateDailyEnabled").value(true))
                .andExpect(jsonPath("$.numberOfTeams").value(3))
                .andExpect(jsonPath("$.playersPerTeam").value(4))
                .andExpect(jsonPath("$.maxMensalistas").value(6));

        mockMvc.perform(post("/api/v1/peladas").header("Authorization", otherAdmin)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"name":"Other test","dayOfWeek":"FRIDAY","timeOfDay":"20:00",
                                 "duration":1,"timeZone":"Pacific/Kiritimati"}
                                """))
                .andExpect(status().isCreated());
        Long otherId = jdbcTemplate.queryForObject("SELECT id FROM peladas WHERE creator_id = 203", Long.class);
        String otherDetail = "/api/v1/peladas/" + otherId;
        mockMvc.perform(get(otherDetail).header("Authorization", otherAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstSeason.startsOn").value("2027-01-01"))
                .andExpect(jsonPath("$.firstSeason.endsOn").value("2027-12-31"));

        String shorten = "{\"firstSeasonEndsOn\":\"2027-06-30\"}";
        mockMvc.perform(put(otherDetail + "/first-season").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content(shorten))
                .andExpect(status().isForbidden());
        mockMvc.perform(put(detail + "/first-season").header("Authorization", member)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"firstSeasonEndsOn\":\"2026-12-31\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(put(otherDetail + "/first-season").header("Authorization", otherAdmin)
                        .contentType(MediaType.APPLICATION_JSON).content(shorten))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startsOn").value("2027-01-01"))
                .andExpect(jsonPath("$.endsOn").value("2027-06-30"));
        assertThat(jdbcTemplate.queryForObject(
                "SELECT ends_before FROM pelada_seasons WHERE pelada_id = ? AND first_season", LocalDate.class, otherId))
                .isEqualTo(LocalDate.of(2027, 7, 1));
    }

    @Test
    void dailyCreationReturnsConflictOnlyForAnOccupiedSlotInTheSamePelada() throws Exception {
        jdbcTemplate.execute("""
                INSERT INTO users (id,email,username,password,email_verified_at) VALUES
                    (101,'a@migration.test','A','hash',now()),(102,'b@migration.test','B','hash',now());
                INSERT INTO peladas (id,name,day_of_week,time_of_day,duration,auto_create_daily_enabled,
                    number_of_teams,players_per_team,created_at,creator_id) VALUES
                    (101,'A','SATURDAY','19:00',1,false,2,5,now(),101),
                    (102,'B','SATURDAY','19:00',1,false,2,5,now(),102);
                INSERT INTO pelada_members (pelada_id,user_id) VALUES (101,101),(102,102);
                INSERT INTO pelada_admins (pelada_id,user_id) VALUES (101,101),(102,102);
                """);
        String adminA = "Bearer " + jwtService.generateToken(101L, "a@migration.test", 0);
        String adminB = "Bearer " + jwtService.generateToken(102L, "b@migration.test", 0);
        String sameSlot = """
                {"dailyDate":"2026-12-24","dailyTime":"19:00:00"}
                """;
        mockMvc.perform(post("/api/v1/peladas/101/dailies").header("Authorization", adminA)
                        .contentType(MediaType.APPLICATION_JSON).content(sameSlot.replace("19:00:00", "19:00")))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/peladas/101/dailies").header("Authorization", adminA)
                        .contentType(MediaType.APPLICATION_JSON).content(sameSlot))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/api/v1/peladas/102/dailies").header("Authorization", adminB)
                        .contentType(MediaType.APPLICATION_JSON).content(sameSlot))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/peladas/102/dailies").header("Authorization", adminA)
                        .contentType(MediaType.APPLICATION_JSON).content(sameSlot))
                .andExpect(status().isForbidden());

        Long dailyB = jdbcTemplate.queryForObject("SELECT id FROM dailies WHERE pelada_id = 102", Long.class);
        mockMvc.perform(get("/api/v1/peladas/101/dailies").header("Authorization", adminA))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(get("/api/v1/peladas/102/dailies").header("Authorization", adminA))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/dailies/{id}", dailyB).header("Authorization", adminA))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/v1/dailies/{id}/status", dailyB).header("Authorization", adminA)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CANCELED\"}"))
                .andExpect(status().isForbidden());
        assertThat(jdbcTemplate.queryForObject("SELECT status FROM dailies WHERE id = ?", String.class, dailyB))
                .isEqualTo("SCHEDULED");

        // A role change under the pelada lock must take effect before the waiting creation checks access.
        try (var pool = Executors.newVirtualThreadPerTaskExecutor();
             Connection revocation = dataSource.getConnection();
             Statement statement = revocation.createStatement()) {
            revocation.setAutoCommit(false);
            statement.execute("SELECT id FROM peladas WHERE id = 101 FOR UPDATE");
            statement.execute("DELETE FROM pelada_admins WHERE pelada_id = 101 AND user_id = 101");

            var waitingCreate = pool.submit(() -> mockMvc.perform(post("/api/v1/peladas/101/dailies")
                            .header("Authorization", adminA)
                            .contentType(MediaType.APPLICATION_JSON).content(sameSlot.replace("19:00", "20:00")))
                    .andReturn().getResponse().getStatus());
            try {
                await().atMost(5, TimeUnit.SECONDS).until(() -> Boolean.TRUE.equals(jdbcTemplate.queryForObject("""
                        SELECT EXISTS (SELECT 1 FROM pg_stat_activity
                            WHERE cardinality(pg_blocking_pids(pid)) > 0 AND query ILIKE 'select%from peladas%for %')
                        """, Boolean.class)));
            } finally {
                revocation.commit();
            }
            assertThat(waitingCreate.get(10, TimeUnit.SECONDS)).isEqualTo(403);
        }
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM dailies WHERE pelada_id = 101", Integer.class))
                .isEqualTo(1);
    }
}
