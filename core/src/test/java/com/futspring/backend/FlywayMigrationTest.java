package com.futspring.backend;

import com.futspring.backend.domain.auth.JwtService;
import com.futspring.backend.domain.daily.DailySchedulerService;
import com.futspring.backend.domain.daily.results.DailyFinalizeService;
import com.futspring.backend.domain.file.FileUploadService;
import com.futspring.backend.domain.pelada.LancesPublicationService;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.domain.pelada.dto.LancesAppearanceRequest;
import com.futspring.backend.domain.pelada.dto.LancesAppearanceRequest.CoverSource;
import com.futspring.backend.domain.pelada.PeladaSeasonRenewalService;
import com.futspring.backend.domain.stats.SeasonSummaryService;
import com.futspring.backend.support.QueryCounter;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.convention.TestBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import javax.imageio.ImageIO;
import javax.sql.DataSource;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Path;
import java.nio.file.Files;
import java.sql.Connection;
import java.sql.Statement;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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

    @TempDir
    static Path uploads;

    @DynamicPropertySource
    static void postgres(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("app.uploads.dir", () -> uploads.toString());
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

    @Autowired
    private QueryCounter queryCounter;

    @Autowired
    private PeladaSeasonRenewalService renewalService;

    @Autowired
    private DailySchedulerService scheduler;

    @Autowired
    private DailyFinalizeService finalizeService;

    @Autowired
    private SeasonSummaryService seasonSummaries;

    @Autowired
    private LancesPublicationService lances;

    @Autowired
    private FileUploadService files;

    @Autowired
    private PeladaRepository peladas;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private static final Instant DEFAULT_NOW = Instant.parse("2027-01-01T01:00:00Z");
    private static final AtomicReference<Instant> NOW = new AtomicReference<>(DEFAULT_NOW);

    @TestBean
    private Clock clock;

    static Clock clock() {
        return clockAt(ZoneOffset.UTC);
    }

    private static Clock clockAt(ZoneId zone) {
        return new Clock() {
            @Override public ZoneId getZone() { return zone; }
            @Override public Clock withZone(ZoneId newZone) { return clockAt(newZone); }
            @Override public Instant instant() { return NOW.get(); }
        };
    }

    @AfterEach
    void resetClock() {
        NOW.set(DEFAULT_NOW);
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
    void rolloverIncludesTheLastLocalDayAndRunsOnceWithoutAnAdminOrSubscription() throws Exception {
        long id = 301L;
        long seasonId = seedRenewalPelada(id, "America/Recife", "2024-01-01", "2024-03-01");
        jdbcTemplate.update("""
                INSERT INTO dailies (pelada_id,daily_date,daily_time,status,is_finished,created_at,season_id)
                VALUES (?,DATE '2024-02-29','23:45','FINISHED',true,now(),?)
                """, id, seasonId);
        jdbcTemplate.update("INSERT INTO pelada_subscriptions (pelada_id,kind,created_at,updated_at) VALUES (?,'PENDING',now(),now())", id);

        NOW.set(Instant.parse("2024-03-01T02:59:59Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(seasonId)).isNull();
        assertThat(renewalRows(id)).hasSize(1);
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", renewalAdmin(id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].seasonRenewal.startsOn").value("2025-01-01"))
                .andExpect(jsonPath("$[0].seasonRenewal.endsOn").value("2025-02-28"));

        Instant localMidnight = Instant.parse("2024-03-01T03:00:00Z");
        NOW.set(localMidnight);
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(seasonId)).isEqualTo(localMidnight);
        mockMvc.perform(put("/api/v1/peladas/{id}/first-season", id).header("Authorization", renewalAdmin(id))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"firstSeasonEndsOn\":\"2024-12-31\"}"))
                .andExpect(status().isPaymentRequired());

        NOW.set(Instant.parse("2025-01-01T02:59:59Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(renewalRows(id)).hasSize(1);

        NOW.set(Instant.parse("2025-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(renewalRows(id)).containsExactly("2024-01-01/2024-03-01", "2025-01-01/2025-03-01");
        NOW.set(Instant.parse("2025-01-02T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(renewalRows(id)).containsExactly("2024-01-01/2024-03-01", "2025-01-01/2025-03-01");
        assertThat(closedAt(seasonId)).isEqualTo(localMidnight);
        assertThat(jdbcTemplate.queryForObject("SELECT season_id FROM dailies WHERE pelada_id = ?", Long.class, id))
                .isEqualTo(seasonId);
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", renewalAdmin(id)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].seasonRenewal").doesNotExist());
    }

    @Test
    void confirmationAndEditingSerializeAndRejectStaleOrUnrelatedRequests() throws Exception {
        long id = 311L;
        long seasonId = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2027-01-01");
        long otherId = 312L;
        long otherSeason = seedRenewalPelada(otherId, "Pacific/Kiritimati", "2026-01-01", "2027-01-01");
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, otherId);
        String admin = renewalAdmin(id);
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", renewalAdmin(otherId)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[*].seasonRenewal").isEmpty());

        assertThat(renewalStatus(id, renewalAdmin(otherId), renewalBody(seasonId, 0, "2027-01-01", "2027-12-31")))
                .isEqualTo(403);
        assertThat(renewalStatus(id, admin, renewalBody(otherSeason, 0, "2027-01-01", "2027-12-31"))).isEqualTo(409);
        assertThat(renewalStatus(id, admin, renewalBody(seasonId, 0, "2026-12-31", "2027-12-31"))).isEqualTo(400);
        assertThat(renewalStatus(id, admin, renewalBody(seasonId, 0, "2027-02-29", "2027-12-31"))).isEqualTo(400);
        assertThat(renewalStatus(id, admin, renewalBody(seasonId, 0, "2027-01-02", "2027-01-01"))).isEqualTo(400);

        concurrentlyConfirmOrEdit(id, admin, seasonId, 0);
        assertThat(renewalRows(id)).hasSize(2);
        Long nextId = jdbcTemplate.queryForObject(
                "SELECT id FROM pelada_seasons WHERE pelada_id = ? AND confirmed_renewal", Long.class, id);
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].seasonRenewal.confirmed").value(true));
        concurrentlyConfirmOrEdit(id, admin, nextId, 0);
        assertThat(renewalRows(id)).hasSize(2);
        mockMvc.perform(put("/api/v1/peladas/{id}/first-season", id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"firstSeasonEndsOn\":\"2026-12-30\"}"))
                .andExpect(status().isConflict());
        mockMvc.perform(get("/api/v1/peladas/{id}", id).header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.firstSeason.editable").value(false));

        renewalService.closeAndRenewSeasons(); // 01:00 UTC is already January in Kiritimati, still December in Recife
        assertThat(closedAt(seasonId)).isNull();
        assertThat(closedAt(otherSeason)).isEqualTo(DEFAULT_NOW);
        assertThat(renewalRows(otherId)).hasSize(2);
        NOW.set(Instant.parse("2027-01-03T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(renewalRows(id)).hasSize(2);
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].seasonRenewal").doesNotExist());
    }

    @Test
    void renewalReusesTheAdjacentBackfillWithoutLosingScheduledGames() throws Exception {
        long id = 331L;
        long closing = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2027-01-01");
        long imported = seedBackfilledCalendar(id, 2027, "2027-01-09");
        seedBackfilledCalendar(id, 2028, "2028-04-08");
        // V26 already allows an explicit link to a session outside the receiving period.
        seedLinkedScheduledSession(id, imported, "2026-12-31");
        String admin = renewalAdmin(id);
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].seasonRenewal.seasonId").value(closing))
                .andExpect(jsonPath("$[0].seasonRenewal.confirmed").value(false))
                .andExpect(jsonPath("$[0].seasonRenewal.startsOn").value("2027-01-01"))
                .andExpect(jsonPath("$[0].seasonRenewal.endsOn").value("2027-12-31"));

        assertThat(renewalStatus(id, admin, renewalBody(closing, 0, "2027-01-10", "2027-09-30"))).isEqualTo(400);
        assertThat(renewalStatus(id, admin, renewalBody(closing, 0, "2027-01-01", "2027-01-08"))).isEqualTo(400);
        assertThat(renewalStatus(id, admin, renewalBody(closing, 0, "2027-01-01", "2028-01-01"))).isEqualTo(400);
        assertThat(renewalStatus(id, admin, renewalBody(closing, 0, "2027-01-02", "2027-09-30"))).isEqualTo(200);
        assertThat(renewalStatus(id, admin, renewalBody(closing, 0, "2027-01-01", "2027-12-31"))).isEqualTo(409);
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].seasonRenewal.seasonId").value(imported))
                .andExpect(jsonPath("$[0].seasonRenewal.confirmed").value(true));

        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(closing)).isEqualTo(NOW.get());
        assertThat(renewalRows(id)).containsExactly("2026-01-01/2027-01-01", "2027-01-02/2027-10-01", "2028-01-01/2029-01-01");
        assertThat(linkedSeason(id, "2026-12-31")).isEqualTo(imported);
        assertThat(linkedSeason(id, "2027-01-09")).isEqualTo(imported);
    }

    @Test
    void unansweredRolloverKeepsAdjacentBackfillAndFillsTheGapBeforeDistantBackfill() throws Exception {
        long adjacent = 341L;
        seedRenewalPelada(adjacent, "America/Recife", "2026-01-01", "2026-10-30");
        long importedAdjacent = seedBackfilledCalendar(adjacent, 2027, "2027-11-13");
        long distant = 342L;
        long closing = seedRenewalPelada(distant, "America/Recife", "2026-01-01", "2026-10-30");
        long importedDistant = seedBackfilledCalendar(distant, 2029, "2029-04-07");
        String admin = renewalAdmin(distant);

        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", renewalAdmin(adjacent)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].seasonRenewal.endsOn").value("2027-12-31"));
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].seasonRenewal.startsOn").value("2027-01-01"))
                .andExpect(jsonPath("$[0].seasonRenewal.endsOn").value("2027-10-29"));
        assertThat(renewalStatus(distant, admin, renewalBody(closing, 0, "2027-01-01", "2029-01-01"))).isEqualTo(400);
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(closing)).isEqualTo(DEFAULT_NOW);
        assertThat(renewalRows(distant)).containsExactly("2026-01-01/2026-10-30", "2029-01-01/2030-01-01");

        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(renewalRows(adjacent)).containsExactly("2026-01-01/2026-10-30", "2027-01-01/2028-01-01");
        assertThat(renewalRows(distant)).containsExactly("2026-01-01/2026-10-30", "2027-01-01/2027-10-30", "2029-01-01/2030-01-01");
        NOW.set(Instant.parse("2028-01-02T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        renewalService.closeAndRenewSeasons();
        assertThat(renewalRows(distant)).containsExactly("2026-01-01/2026-10-30", "2027-01-01/2027-10-30", "2028-01-01/2028-10-30", "2029-01-01/2030-01-01");
        assertThat(linkedSeason(adjacent, "2027-11-13")).isEqualTo(importedAdjacent);
        assertThat(linkedSeason(distant, "2029-04-07")).isEqualTo(importedDistant);
    }

    private long seedBackfilledCalendar(long peladaId, int year, String dailyDate) {
        long seasonId = jdbcTemplate.queryForObject("""
                INSERT INTO pelada_seasons (pelada_id,starts_on,ends_before) VALUES (?,?,?) RETURNING id
                """, Long.class, peladaId, LocalDate.of(year, 1, 1), LocalDate.of(year + 1, 1, 1));
        seedLinkedScheduledSession(peladaId, seasonId, dailyDate);
        return seasonId;
    }

    private void seedLinkedScheduledSession(long peladaId, long seasonId, String dailyDate) {
        jdbcTemplate.update("""
                INSERT INTO dailies (pelada_id,daily_date,daily_time,status,is_finished,created_at,season_id)
                VALUES (?,?,'20:00','SCHEDULED',false,TIMESTAMP '2026-12-01 00:00:00',?)
                """, peladaId, LocalDate.parse(dailyDate), seasonId);
    }

    private long linkedSeason(long peladaId, String dailyDate) {
        return jdbcTemplate.queryForObject("SELECT season_id FROM dailies WHERE pelada_id = ? AND daily_date = ?",
                Long.class, peladaId, LocalDate.parse(dailyDate));
    }

    @Test
    void firstSeasonEditInvalidatesAProposalBeforeConfirmation() throws Exception {
        long id = 321L;
        long seasonId = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-10-30");
        NOW.set(Instant.parse("2026-10-29T22:00:00Z"));
        String admin = renewalAdmin(id);
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].seasonRenewal.endsOn").value("2027-10-29"));
        mockMvc.perform(put("/api/v1/peladas/{id}/first-season", id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"firstSeasonEndsOn\":\"2026-12-15\"}"))
                .andExpect(status().isOk());
        assertThat(renewalStatus(id, admin, renewalBody(seasonId, 0, "2027-01-01", "2027-10-29"))).isEqualTo(409);
        NOW.set(Instant.parse("2026-12-16T03:00:00Z"));
        // Lock the period at the calendar boundary, even before the job runs.
        mockMvc.perform(put("/api/v1/peladas/{id}/first-season", id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"firstSeasonEndsOn\":\"2026-12-31\"}"))
                .andExpect(status().isConflict());
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].seasonRenewal.endsOn").value("2027-12-15"));
    }

    private void concurrentlyConfirmOrEdit(long id, String admin, long seasonId, int revision) throws Exception {
        var start = new CountDownLatch(1);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var first = workers.submit(() -> {
                start.await();
                return renewalStatus(id, admin, renewalBody(seasonId, revision, "2027-01-01", "2027-09-30"));
            });
            var second = workers.submit(() -> {
                start.await();
                return renewalStatus(id, admin, renewalBody(seasonId, revision, "2027-01-03", "2027-10-31"));
            });
            start.countDown();
            assertThat(List.of(first.get(10, TimeUnit.SECONDS), second.get(10, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(200, 409);
        }
    }

    private long seedRenewalPelada(long id, String zone, String startsOn, String endsBefore) {
        jdbcTemplate.update("INSERT INTO users (id,email,username,password,email_verified_at) VALUES (?,?,?,'hash',now())",
                id, renewalEmail(id), "Renewal " + id);
        jdbcTemplate.update("""
                INSERT INTO peladas (id,name,day_of_week,time_of_day,duration,auto_create_daily_enabled,
                    number_of_teams,players_per_team,created_at,creator_id,time_zone)
                VALUES (?,'Renewal','MONDAY','19:00',1,false,2,5,now(),?,?)
                """, id, id, zone);
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, id);
        jdbcTemplate.update("INSERT INTO pelada_admins (pelada_id,user_id) VALUES (?,?)", id, id);
        return jdbcTemplate.queryForObject("""
                INSERT INTO pelada_seasons (pelada_id,starts_on,ends_before,first_season)
                VALUES (?,?,?,true) RETURNING id
                """, Long.class, id, LocalDate.parse(startsOn), LocalDate.parse(endsBefore));
    }

    private List<String> renewalRows(long id) {
        return jdbcTemplate.queryForList("""
                SELECT starts_on || '/' || ends_before FROM pelada_seasons WHERE pelada_id = ? ORDER BY starts_on
                """, String.class, id);
    }

    private Instant closedAt(long seasonId) {
        return jdbcTemplate.queryForObject("SELECT closed_at FROM pelada_seasons WHERE id = ?",
                (rs, row) -> rs.getTimestamp(1) == null ? null : rs.getTimestamp(1).toInstant(), seasonId);
    }

    private int renewalStatus(long id, String token, String body) throws Exception {
        return mockMvc.perform(put("/api/v1/peladas/{id}/season-renewal", id).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andReturn().getResponse().getStatus();
    }

    private static String renewalBody(long seasonId, int revision, String startsOn, String endsOn) {
        return """
                {"seasonId":%d,"revision":%d,"startsOn":"%s","endsOn":"%s"}
                """.formatted(seasonId, revision, startsOn, endsOn);
    }

    private String renewalAdmin(long id) {
        return "Bearer " + jwtService.generateToken(id, renewalEmail(id), 0);
    }

    private static String renewalEmail(long id) {
        return "renewal" + id + "@migration.test";
    }

    @Test
    void interseasonPolicyIsProspectiveAndPreseasonLinksOnceOnConfirmation() throws Exception {
        long id = 30701;
        long previous = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-10-30");
        long other = 30702;
        long otherSeason = seedRenewalPelada(other, "America/Recife", "2026-01-01", "2026-10-30");
        seedLinkedScheduledSession(other, otherSeason, "2026-10-29");
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, other);

        NOW.set(Instant.parse("2026-10-30T02:59:59Z"));
        String admin = renewalAdmin(id);
        mockMvc.perform(get("/api/v1/peladas/{id}", id).header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.interseasonPolicy").value("FRIENDLY"));
        createDaily(id, "2026-10-29");
        assertAssignment(id, "2026-10-29", "REGULAR", previous, null);
        mockMvc.perform(put("/api/v1/peladas/{id}/first-season", id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                        {"firstSeasonEndsOn":"2026-10-28"}
                        """))
                .andExpect(status().isBadRequest());

        NOW.set(Instant.parse("2026-10-30T03:00:00Z"));
        createDaily(id, "2026-10-30");
        assertAssignment(id, "2026-10-30", "FRIENDLY", null, null);
        assertThat(setInterseasonPolicy(id, renewalAdmin(other), "PRESEASON")).isEqualTo(403);
        assertThat(setInterseasonPolicy(other, admin, "PRESEASON")).isEqualTo(403);
        assertThat(setInterseasonPolicy(id, admin, "INVALID")).isEqualTo(400);
        assertThat(setInterseasonPolicy(id, admin, "PRESEASON")).isEqualTo(200);

        createDaily(id, "2026-10-31");
        assertAssignment(id, "2026-10-31", "PRESEASON", null, previous);
        assertThat(setInterseasonPolicy(id, admin, "FRIENDLY")).isEqualTo(200);
        createDaily(id, "2026-11-01");
        assertAssignment(id, "2026-11-01", "FRIENDLY", null, null);

        assertThat(renewalStatus(id, admin, renewalBody(previous, 0, "2026-11-04", "2027-10-29"))).isEqualTo(200);
        long next = linkedSeason(id, "2026-10-31");
        assertThat(next).isNotEqualTo(previous);
        assertThat(setInterseasonPolicy(id, admin, "PRESEASON")).isEqualTo(200);
        createDaily(id, "2026-11-03");
        assertAssignment(id, "2026-11-03", "PRESEASON", next, null);
        createDaily(id, "2026-11-04");
        assertAssignment(id, "2026-11-04", "REGULAR", next, null);
        renewalService.closeAndRenewSeasons();
        renewalService.closeAndRenewSeasons();
        assertAssignment(id, "2026-10-30", "FRIENDLY", null, null);
        assertAssignment(id, "2026-10-31", "PRESEASON", next, null);
        assertAssignment(id, "2026-11-01", "FRIENDLY", null, null);
        assertAssignment(other, "2026-10-29", null, otherSeason, null);

        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM dailies WHERE pelada_id = ?", Integer.class, id))
                .isEqualTo(6);
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM dailies WHERE pelada_id = ? AND season_id = ?",
                Integer.class, id, next)).isEqualTo(3);
    }

    @Test
    void schedulerAssignsUsingTheLocalSessionDateAndResolvesPendingPreseason() throws Exception {
        long id = 30703;
        long previous = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-10-30");
        assertThat(setInterseasonPolicy(id, renewalAdmin(id), "PRESEASON")).isEqualTo(200);
        jdbcTemplate.update("UPDATE peladas SET auto_create_daily_enabled = true, day_of_week = 'FRIDAY' WHERE id = ?", id);

        NOW.set(Instant.parse("2026-10-29T14:00:00Z")); // Friday starts within 24h in Recife
        scheduler.autoCreateDailies();
        assertAssignment(id, "2026-10-30", "PRESEASON", null, previous);

        NOW.set(Instant.parse("2027-01-01T01:00:00Z")); // Still Thursday, December 31 in Recife
        scheduler.autoCreateDailies();
        scheduler.autoCreateDailies();
        long next = linkedSeason(id, "2027-01-01");
        assertAssignment(id, "2026-10-30", "PRESEASON", next, null);
        assertAssignment(id, "2027-01-01", "REGULAR", next, null);
        assertThat(renewalRows(id)).containsExactly("2026-01-01/2026-10-30", "2027-01-01/2027-10-30");
        jdbcTemplate.update("UPDATE peladas SET auto_create_daily_enabled = false WHERE id = ?", id);
    }

    @Test
    void automaticRenewalLinksPreseasonWithoutRereadingThePreference() throws Exception {
        long id = 30704;
        long previous = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-10-30");
        assertThat(setInterseasonPolicy(id, renewalAdmin(id), "PRESEASON")).isEqualTo(200);
        createDaily(id, "2026-11-10");
        assertAssignment(id, "2026-11-10", "PRESEASON", null, previous);
        assertThat(setInterseasonPolicy(id, renewalAdmin(id), "FRIENDLY")).isEqualTo(200);

        NOW.set(Instant.parse("2027-01-01T02:59:59Z"));
        renewalService.closeAndRenewSeasons();
        assertAssignment(id, "2026-11-10", "PRESEASON", null, previous);
        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        long next = linkedSeason(id, "2026-11-10");
        assertAssignment(id, "2026-11-10", "PRESEASON", next, null);
        assertThat(renewalRows(id)).containsExactly("2026-01-01/2026-10-30", "2027-01-01/2027-10-30");
    }

    @Test
    void farPreseasonWaitsForASeasonThatHasNotEndedOnTheSessionDate() throws Exception {
        long id = 30705;
        long previous = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-10-30");
        NOW.set(Instant.parse("2026-11-01T12:00:00Z"));
        assertThat(setInterseasonPolicy(id, renewalAdmin(id), "PRESEASON")).isEqualTo(200);
        createDaily(id, "2026-11-10");
        createDaily(id, "2027-10-30"); // Exclusive end of the projected 2027 season
        createDaily(id, "2027-11-10");
        assertAssignment(id, "2027-11-10", "PRESEASON", null, previous);
        assertThat(renewalRows(id)).containsExactly("2026-01-01/2026-10-30");

        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        long season2027 = linkedSeason(id, "2026-11-10");
        assertAssignment(id, "2027-11-10", "PRESEASON", null, season2027);
        assertAssignment(id, "2027-10-30", "PRESEASON", null, season2027);
        createDaily(id, "2027-11-11");
        assertAssignment(id, "2027-11-11", "PRESEASON", null, season2027);
        assertThat(setInterseasonPolicy(id, renewalAdmin(id), "FRIENDLY")).isEqualTo(200);
        createDaily(id, "2027-11-12");

        NOW.set(Instant.parse("2028-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        renewalService.closeAndRenewSeasons();
        long season2028 = linkedSeason(id, "2027-11-10");
        assertThat(season2028).isNotEqualTo(season2027);
        assertAssignment(id, "2026-11-10", "PRESEASON", season2027, null);
        assertAssignment(id, "2027-11-10", "PRESEASON", season2028, null);
        assertAssignment(id, "2027-10-30", "PRESEASON", season2028, null);
        assertAssignment(id, "2027-11-11", "PRESEASON", season2028, null);
        assertAssignment(id, "2027-11-12", "FRIENDLY", null, null);
        assertThat(renewalRows(id)).containsExactly(
                "2026-01-01/2026-10-30", "2027-01-01/2027-10-30", "2028-01-01/2028-10-30");
    }

    @Test
    void renewalResolvesFarPreseasonWhenAnImportedSuccessorAlreadyExists() throws Exception {
        long startsOnTime = 30706;
        long missedRollover = 30707;
        long firstOnTime = seedRenewalPelada(startsOnTime, "America/Recife", "2026-01-01", "2026-10-30");
        long firstMissed = seedRenewalPelada(missedRollover, "America/Recife", "2026-01-01", "2026-10-30");
        long importedOnTime = seedBackfilledCalendar(startsOnTime, 2028, "2028-04-05");
        long importedMissed = seedBackfilledCalendar(missedRollover, 2028, "2028-04-05");

        NOW.set(Instant.parse("2026-11-01T12:00:00Z"));
        for (long id : List.of(startsOnTime, missedRollover)) {
            assertThat(setInterseasonPolicy(id, renewalAdmin(id), "PRESEASON")).isEqualTo(200);
            createDaily(id, "2027-11-10");
        }
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(firstMissed)).isNotNull();
        assertAssignment(startsOnTime, "2027-11-10", "PRESEASON", null, firstOnTime);
        assertAssignment(missedRollover, "2027-11-10", "PRESEASON", null, firstMissed);

        // Scheduling on the first day of the available 2027 default reserves only that season.
        createDaily(startsOnTime, "2027-01-01");
        assertAssignment(startsOnTime, "2027-11-10", "PRESEASON", importedOnTime, null);
        assertAssignment(startsOnTime, "2028-04-05", null, importedOnTime, null);
        assertThat(renewalRows(startsOnTime)).hasSize(3);

        // Jump over 2027. The imported season starts without a calendar insert for this pelada.
        NOW.set(Instant.parse("2028-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertAssignment(missedRollover, "2027-11-10", "PRESEASON", importedMissed, null);
        assertAssignment(missedRollover, "2028-04-05", null, importedMissed, null);
        assertThat(renewalRows(missedRollover)).containsExactly("2026-01-01/2026-10-30", "2028-01-01/2029-01-01");
    }

    @Test
    void awardSettingsAreScopedAndDoNotRewriteHistoricalWinners() throws Exception {
        long id = 30901;
        long other = 30902;
        long season = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-11-01");
        long otherSeason = seedRenewalPelada(other, "America/Recife", "2026-01-01", "2026-11-01");
        seedStatistics(id, id, "2026-10-30", "REGULAR", season, null, 2);
        jdbcTemplate.update("UPDATE pelada_seasons SET closed_at = now() WHERE id = ?", season);
        String admin = renewalAdmin(id);
        String outsider = renewalAdmin(other);
        String settings = "/api/v1/peladas/%d/award-settings".formatted(id);
        String detail = "/api/v1/peladas/" + id;
        String awards = detail + "/awards";

        mockMvc.perform(get(detail).header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabledAwards").value(contains("ARTILHEIRO", "GARCOM")));
        mockMvc.perform(get(awards).header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories[*].type").value(contains("ARTILHEIRO", "GARCOM")));

        mockMvc.perform(put(settings).header("Authorization", outsider)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"enabledAwards\":[]}"))
                .andExpect(status().isForbidden());
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, other);
        mockMvc.perform(put(settings).header("Authorization", outsider)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"enabledAwards\":[]}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/v1/peladas/30903/award-settings").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"enabledAwards\":[]}"))
                .andExpect(status().isNotFound());
        for (String body : List.of("{}", "{\"enabledAwards\":null}", "{\"enabledAwards\":[null]}",
                "{\"enabledAwards\":[0]}", "{\"enabledAwards\":[\"UNKNOWN\"]}",
                "{\"enabledAwards\":[\"GARCOM\",\"GARCOM\"]}")) {
            mockMvc.perform(put(settings).header("Authorization", admin)
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest());
        }
        mockMvc.perform(get(detail).header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabledAwards").value(contains("ARTILHEIRO", "GARCOM")));

        String all = """
                {"enabledAwards":["ARTILHEIRO","GARCOM","PLAYMAKER","PUSKAS","BOLA_MURCHA",
                                  "MAIOR_VENCEDOR","MAIS_PRESENTE","REI_DA_PELADA"]}
                """;
        mockMvc.perform(put(settings).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON).content(all))
                .andExpect(status().isOk()).andExpect(jsonPath("$.enabledAwards.length()").value(8));
        mockMvc.perform(get(awards).header("Authorization", outsider).param("seasonId", Long.toString(season)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalCategories").value(8))
                .andExpect(jsonPath("$.totalAwardsDistributed").value(1));
        for (int retry = 0; retry < 2; retry++) {
            mockMvc.perform(put(settings).header("Authorization", admin)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"enabledAwards\":[]}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.enabledAwards").isEmpty());
        }
        mockMvc.perform(get(awards).header("Authorization", outsider).param("seasonId", Long.toString(season)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.categories").isEmpty())
                .andExpect(jsonPath("$.totalAwardsDistributed").value(0));
        mockMvc.perform(get(awards).header("Authorization", admin).param("seasonId", Long.toString(otherSeason)))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/peladas/" + other).header("Authorization", outsider))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabledAwards").value(contains("ARTILHEIRO", "GARCOM")));

        mockMvc.perform(put(settings).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"enabledAwards\":[\"PUSKAS\"]}"))
                .andExpect(status().isOk());
        mockMvc.perform(get(awards).header("Authorization", outsider).param("seasonId", Long.toString(season)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalAwardsDistributed").value(1))
                .andExpect(jsonPath("$.categories[0].topWinners[0].userId").value(id));
    }

    @Test
    void seasonalStatisticsShareTheResolvedAssignmentAndStayBatched() throws Exception {
        long id = 30801;
        long previous = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-11-01");
        long next = seedBackfilledCalendar(id, 2027, "2027-12-01");
        long empty = seedBackfilledCalendar(id, 2028, "2028-12-01");
        long other = 30802;
        long otherSeason = seedRenewalPelada(other, "America/Recife", "2027-01-01", "2028-01-01");
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, other);
        String token = renewalAdmin(id);
        String base = "/api/v1/peladas/" + id;
        String player = base + "/members/" + id;
        mockMvc.perform(put(base + "/award-settings").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                            {"enabledAwards":["ARTILHEIRO","GARCOM","PLAYMAKER","PUSKAS","BOLA_MURCHA",
                            "MAIOR_VENCEDOR","MAIS_PRESENTE","REI_DA_PELADA"]}
                            """))
                .andExpect(status().isOk());

        seedStatistics(id, id, "2026-10-30", "REGULAR", previous, null, 2);
        seedStatistics(id, id, "2026-11-06", "PRESEASON", next, null, 3);
        seedStatistics(id, other, "2027-01-08", "REGULAR", next, null, 4);
        seedStatistics(id, id, "2026-11-13", "FRIENDLY", null, null, 7);
        seedStatistics(id, id, "2026-11-20", "PRESEASON", null, previous, 11);
        seedStatistics(other, other, "2027-01-08", "REGULAR", otherSeason, null, 50);
        jdbcTemplate.update("""
                INSERT INTO rankings (pelada_id,user_id,goals,assists,matches_played,wins) VALUES
                (?,?,23,4,8,4),(?,?,4,1,2,1)
                """, id, id, id, other);

        mockMvc.perform(get(base + "/ranking").header("Authorization", token).param("seasonId", Long.toString(next)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userId").value(other)).andExpect(jsonPath("$[0].goals").value(4))
                .andExpect(jsonPath("$[1].userId").value(id)).andExpect(jsonPath("$[1].goals").value(3));
        mockMvc.perform(get(base + "/ranking").header("Authorization", token).param("seasonId", Long.toString(previous)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].goals").value(2));
        mockMvc.perform(get(base + "/ranking").header("Authorization", token).param("seasonId", "0"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].goals").value(23));

        mockMvc.perform(get(player + "/stats").header("Authorization", token).param("seasonId", Long.toString(next)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.goals").value(3))
                .andExpect(jsonPath("$.assists").value(1)).andExpect(jsonPath("$.matchesPlayed").value(2))
                .andExpect(jsonPath("$.wins").value(1)).andExpect(jsonPath("$.matchWins").value(2))
                .andExpect(jsonPath("$.puskasWins").value(1));
        mockMvc.perform(get(player + "/history").header("Authorization", token)
                        .param("seasonId", Long.toString(next)).param("limit", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalSessions").value(1))
                .andExpect(jsonPath("$.rows[0].date").value("2026-11-06"));

        mockMvc.perform(get(base + "/attendance").header("Authorization", token).param("seasonId", Long.toString(next)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalSessions").value(2))
                .andExpect(jsonPath("$.rows[0].rate").value(0.5));
        mockMvc.perform(get(base + "/attendance").header("Authorization", token).param("seasonId", "0"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalSessions").value(5))
                .andExpect(jsonPath("$.rows[0].rate").value(0.8));
        mockMvc.perform(get(base + "/awards").header("Authorization", token).param("seasonId", Long.toString(next)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalAwardsDistributed").value(2))
                .andExpect(jsonPath("$.categories[0].topWinners[0].count").value(4))
                .andExpect(jsonPath("$.categories[1].topWinners[*].count").value(contains(1, 1)))
                .andExpect(jsonPath("$.categories[2].topWinners[*].count").value(contains(5, 4)))
                .andExpect(jsonPath("$.categories[5].topWinners[*].count").value(contains(2, 2)))
                .andExpect(jsonPath("$.categories[6].topWinners[*].attendancePercentage").value(contains(50, 50)))
                .andExpect(jsonPath("$.categories[7].topWinners[*].count").value(contains(1, 1)));
        mockMvc.perform(get(base + "/awards").header("Authorization", token).param("seasonId", "0"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalAwardsDistributed").value(5));

        mockMvc.perform(get(base + "/ranking").header("Authorization", token).param("seasonId", Long.toString(empty)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get(base + "/attendance").header("Authorization", token).param("seasonId", Long.toString(empty)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalSessions").value(0))
                .andExpect(jsonPath("$.rows[0].rate").value(0.0));

        mockMvc.perform(get(base + "/awards").header("Authorization", token).param("seasonId", Long.toString(empty)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.categories[*].topWinners[*]").isEmpty());

        for (String path : List.of("/ranking", "/attendance", "/awards", "/members/" + id + "/stats",
                "/members/" + id + "/history")) {
            mockMvc.perform(get(base + path).header("Authorization", token).param("seasonId", Long.toString(otherSeason)))
                    .andExpect(status().isNotFound());
        }
        mockMvc.perform(get(base + "/ranking").header("Authorization", token).param("seasonId", "-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get(base + "/ranking").header("Authorization", token).param("seasonId", "invalid"))
                .andExpect(status().isBadRequest());

        long few = seasonalStatisticsStatements(base, token, next);
        for (int i = 0; i < 18; i++) {
            long memberId = id * 100 + i;
            jdbcTemplate.update("INSERT INTO users (id,email,username,password,email_verified_at) VALUES (?,?,?,'hash',now())",
                    memberId, renewalEmail(memberId), "Batch " + memberId);
            jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, memberId);
            seedStatistics(id, memberId, LocalDate.of(2027, 2, 1).plusDays(i).toString(), "REGULAR", next, null, i);
        }
        assertThat(seasonalStatisticsStatements(base, token, next)).isEqualTo(few).isPositive();
    }

    @Test
    void seasonCatalogDefaultsToTheLastStartedEditionUntilLocalMidnight() throws Exception {
        long id = 30803;
        long previous = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-11-01");
        long next = seedBackfilledCalendar(id, 2027, "2027-12-01");
        long other = 30804;
        seedRenewalPelada(other, "America/Recife", "2026-01-01", "2027-01-01");
        String base = "/api/v1/peladas/" + id;

        NOW.set(Instant.parse("2027-01-01T02:59:59Z"));
        mockMvc.perform(get(base + "/seasons").header("Authorization", renewalAdmin(id)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.defaultSeason.id").value(previous))
                .andExpect(jsonPath("$.defaultSeason.endsOn").value("2026-10-31"))
                .andExpect(jsonPath("$.interseason").value(true))
                .andExpect(jsonPath("$.seasons.length()").value(1));
        mockMvc.perform(get(base + "/seasons").header("Authorization", renewalAdmin(other)))
                .andExpect(status().isForbidden());

        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        mockMvc.perform(get(base + "/seasons").header("Authorization", renewalAdmin(id)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.defaultSeason.id").value(next))
                .andExpect(jsonPath("$.interseason").value(false))
                .andExpect(jsonPath("$.seasons[1].id").value(previous));
    }

    @Test
    void seasonSummaryCapturesScopedTotalsAndTiesAtLocalClosureAndSurvivesRenewal() throws Exception {
        long id = 31101;
        long season = seedRenewalPelada(id, "America/Recife", "2026-02-01", "2026-03-01");
        long member = 31102;
        long otherSeason = seedRenewalPelada(member, "America/Recife", "2026-01-01", "2026-03-01");
        long outsider = 31103;
        seedRenewalPelada(outsider, "America/Recife", "2026-01-01", "2026-03-01");
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, member);
        jdbcTemplate.update("UPDATE peladas SET award_mask = 255 WHERE id = ?", id);

        long january = seedSummarySession(id, season, "2026-01-31", "PRESEASON", "FINISHED", 3, 2);
        long february = seedSummarySession(id, season, "2026-02-01", "REGULAR", "FINISHED", 2, 1);
        long lastDay = seedSummarySession(id, season, "2026-02-28", "REGULAR", "FINISHED", 1, 1);
        seedSummarySession(id, season, "2026-02-27", "REGULAR", "FINISHED", null, null);
        seedSummarySession(id, season, "2026-02-25", "REGULAR", "CANCELED", 12, 12);
        seedSummarySession(id, null, "2026-01-30", "FRIENDLY", "FINISHED", 10, 10);
        seedSummarySession(member, otherSeason, "2026-02-12", "REGULAR", "FINISHED", 8, 8);

        seedSummaryPlayer(january, id, 1, 1);
        seedSummaryPlayer(january, member, 1, 1);
        seedSummaryPlayer(february, id, 1, 1);
        seedSummaryPlayer(lastDay, id, 0, 1);
        seedSummaryPlayer(lastDay, member, 1, 1);
        seedSummaryPlayer(lastDay, outsider, 0, 0);
        jdbcTemplate.update("UPDATE user_daily_stats SET assists = 3 WHERE daily_id = ? AND user_id = ?", lastDay, member);
        long award = jdbcTemplate.queryForObject("INSERT INTO daily_awards (daily_id) VALUES (?) RETURNING id",
                Long.class, january);
        jdbcTemplate.update("INSERT INTO daily_award_puskas (daily_award_id,user_id) VALUES (?,?),(?,?)",
                award, id, award, member);

        NOW.set(Instant.parse("2026-03-01T02:59:59Z"));
        renewalService.closeAndRenewSeasons();
        summary(id, season, renewalAdmin(member)).andExpect(status().isNoContent());
        summary(id, season, null).andExpect(status().isUnauthorized());
        summary(id, season, renewalAdmin(outsider)).andExpect(status().isForbidden());
        summary(id, otherSeason, renewalAdmin(member)).andExpect(status().isNotFound());
        summary(id, 0, renewalAdmin(member)).andExpect(status().isBadRequest());

        NOW.set(Instant.parse("2026-03-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(season)).isEqualTo(NOW.get());
        String original = summary(id, season, renewalAdmin(member))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seasonId").value(season))
                .andExpect(jsonPath("$.sessions").value(4))
                .andExpect(jsonPath("$.matches").value(3))
                .andExpect(jsonPath("$.goals").value(10))
                .andExpect(jsonPath("$.goalRecords[*].month").value(contains("2026-01", "2026-02")))
                .andExpect(jsonPath("$.goalRecords[*].count").value(contains(5, 5)))
                .andExpect(jsonPath("$.playerRecords[*].month").value(contains("2026-01", "2026-02")))
                .andExpect(jsonPath("$.playerRecords[*].count").value(contains(2, 2)))
                .andExpect(jsonPath("$.awards.length()").value(8))
                .andExpect(jsonPath("$.awards[0].type").value("ARTILHEIRO"))
                .andExpect(jsonPath("$.awards[0].winners[*].count").value(contains(2, 2)))
                .andExpect(jsonPath("$.awards[2].type").value("PLAYMAKER"))
                .andExpect(jsonPath("$.awards[2].winners[0].count").value(5))
                .andExpect(jsonPath("$.awards[2].winners[0].playmaker.goals").value(2))
                .andExpect(jsonPath("$.awards[2].winners[0].playmaker.assists").value(3))
                .andExpect(jsonPath("$.awards[3].type").value("PUSKAS"))
                .andExpect(jsonPath("$.awards[3].winners[*].count").value(contains(1, 1)))
                .andExpect(jsonPath("$.awards[6].winners[0].attendancePercentage").value(75))
                .andReturn().getResponse().getContentAsString();

        jdbcTemplate.update("UPDATE matches SET team1score = 20 WHERE daily_id = ?", lastDay);
        jdbcTemplate.update("UPDATE user_daily_stats SET assists = 0 WHERE daily_id = ? AND user_id = ?", lastDay, member);
        jdbcTemplate.update("UPDATE peladas SET award_mask = 0 WHERE id = ?", id);
        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        renewalService.closeAndRenewSeasons();
        assertThat(renewalRows(id)).hasSize(2);
        assertThat(summary(id, season, renewalAdmin(member)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).isEqualTo(original);
    }

    @Test
    void seasonSummaryWaitsForLastLocalSessionToCommitAfterMidnight() throws Exception {
        long id = 31109;
        long season = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2027-01-01");
        long canceled = seedSummarySession(id, season, "2026-12-30", "REGULAR", "IN_COURSE", 4, 4);
        long lastDay = seedSummarySession(id, season, "2026-12-31", "REGULAR", "IN_COURSE", 2, 1);
        seedLinkedScheduledSession(id, season, "2026-12-29");
        seedSummarySession(id, null, "2026-12-28", "FRIENDLY", "IN_COURSE", 10, 10);
        jdbcTemplate.update("""
                INSERT INTO team_players (team_id,user_id)
                SELECT team1_id, ? FROM matches WHERE daily_id = ?
                """, id, lastDay);
        jdbcTemplate.update("""
                INSERT INTO player_match_stats (match_id,user_id,goals,assists)
                SELECT id, ?, 2, 0 FROM matches WHERE daily_id = ?
                """, id, lastDay);

        NOW.set(Instant.parse("2027-01-01T02:59:59Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(season)).isNull();
        assertThat(renewalRows(id)).hasSize(1);
        summary(id, season, renewalAdmin(id)).andExpect(status().isNoContent());

        Instant midnight = Instant.parse("2027-01-01T03:00:00Z");
        NOW.set(midnight);
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(season)).isEqualTo(midnight);
        assertThat(renewalRows(id)).hasSize(2);
        summary(id, season, renewalAdmin(id)).andExpect(status().isNoContent());

        jdbcTemplate.update("UPDATE dailies SET status = 'CANCELED' WHERE id = ?", canceled);
        NOW.set(Instant.parse("2027-01-01T03:05:00Z"));
        var finalizedUncommitted = new CountDownLatch(1);
        var allowCommit = new CountDownLatch(1);
        var transaction = new TransactionTemplate(transactionManager);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var finalized = executor.submit(() -> transaction.executeWithoutResult(status -> {
                finalizeService.finalizeDaily(lastDay, List.of(), List.of(), renewalEmail(id));
                peladas.flush();
                finalizedUncommitted.countDown();
                await().atMost(10, TimeUnit.SECONDS).until(() -> allowCommit.getCount() == 0);
            }));
            try {
                assertThat(finalizedUncommitted.await(10, TimeUnit.SECONDS)).isTrue();
                renewalService.closeAndRenewSeasons();
                summary(id, season, renewalAdmin(id)).andExpect(status().isNoContent());
            } finally {
                allowCommit.countDown();
            }
            finalized.get(10, TimeUnit.SECONDS);
        }

        renewalService.closeAndRenewSeasons();
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(season)).isEqualTo(midnight);
        assertThat(renewalRows(id)).hasSize(2);
        assertThat(lancesNoticeCount(season)).isEqualTo(1);
        summary(id, season, renewalAdmin(id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.publishedAt").value(NOW.get().toString()))
                .andExpect(jsonPath("$.sessions").value(1))
                .andExpect(jsonPath("$.matches").value(1))
                .andExpect(jsonPath("$.goals").value(3))
                .andExpect(jsonPath("$.goalRecords[0].month").value("2026-12"))
                .andExpect(jsonPath("$.goalRecords[0].count").value(3))
                .andExpect(jsonPath("$.playerRecords[0].count").value(1))
                .andExpect(jsonPath("$.awards[0].winners[0].count").value(2));
    }

    @Test
    void seasonSummaryBackfillsPreviouslyClosedSeasonWithNoGames() throws Exception {
        long id = 31104;
        long season = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-04-01");
        Instant alreadyClosed = Instant.parse("2026-04-01T03:10:00Z");
        jdbcTemplate.update("UPDATE pelada_seasons SET closed_at = ? WHERE id = ?",
                java.time.OffsetDateTime.ofInstant(alreadyClosed, ZoneOffset.UTC), season);

        NOW.set(Instant.parse("2026-04-02T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(closedAt(season)).isEqualTo(alreadyClosed);
        summary(id, season, renewalAdmin(id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.sessions").value(0))
                .andExpect(jsonPath("$.matches").value(0))
                .andExpect(jsonPath("$.goals").value(0))
                .andExpect(jsonPath("$.goalRecords").isEmpty())
                .andExpect(jsonPath("$.playerRecords").isEmpty())
                .andExpect(jsonPath("$.awards.length()").value(2))
                .andExpect(jsonPath("$.awards[*].winners.length()").value(contains(0, 0)));
    }

    @Test
    void seasonSummaryKeepsAZeroGoalMatchAndAnonymizesADeletedWinner() throws Exception {
        long id = 31105;
        long season = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2026-04-01");
        long player = 31106;
        jdbcTemplate.update("""
                INSERT INTO users (id,email,username,password,email_verified_at) VALUES (?,?,'Temporary',?,now())
                """, player, renewalEmail(player), passwordEncoder.encode("summary-test-password"));
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, player);
        jdbcTemplate.update("UPDATE peladas SET award_mask = 64 WHERE id = ?", id);
        long game = seedSummarySession(id, season, "2026-03-31", "REGULAR", "FINISHED", 0, 0);
        seedSummaryPlayer(game, player, 0, 1);
        seedSummarySession(id, season, "2026-01-29", "REGULAR", "FINISHED", 0, 0);
        seedSummarySession(id, season, "2026-02-26", "REGULAR", "FINISHED", null, null);

        NOW.set(Instant.parse("2026-04-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        mockMvc.perform(post("/api/v1/users/me/delete").header("Authorization", renewalAdmin(player))
                        .contentType(MediaType.APPLICATION_JSON).content("""
                        {"password":"summary-test-password"}
                        """))
                .andExpect(status().isNoContent());
        summary(id, season, renewalAdmin(id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.matches").value(2))
                .andExpect(jsonPath("$.goals").value(0))
                .andExpect(jsonPath("$.goalRecords[*].month").value(contains("2026-01", "2026-03")))
                .andExpect(jsonPath("$.goalRecords[*].count").value(contains(0, 0)))
                .andExpect(jsonPath("$.playerRecords[0].month").value("2026-03"))
                .andExpect(jsonPath("$.playerRecords[0].count").value(1))
                .andExpect(jsonPath("$.awards.length()").value(1))
                .andExpect(jsonPath("$.awards[0].winners[0].userId").value(nullValue()))
                .andExpect(jsonPath("$.awards[0].winners[0].username").value("Jogador removido"))
                .andExpect(jsonPath("$.awards[0].winners[0].count").value(1));
    }

    @Test
    void seasonSummaryCaptureAndReadUseConstantStatementsAsSeasonDataGrows() {
        long smallPelada = 31107;
        long smallSeason = seedRenewalPelada(smallPelada, "America/Recife", "2026-01-01", "2026-04-01");
        long largePelada = 31108;
        long largeSeason = seedRenewalPelada(largePelada, "America/Recife", "2026-01-01", "2026-04-01");
        long daily = seedSummarySession(smallPelada, smallSeason, "2026-01-01", "REGULAR", "FINISHED", 1, 0);
        seedSummaryPlayer(daily, smallPelada, 1, 1);
        for (int day = 1; day <= 20; day++) {
            long player = 31200L + day;
            jdbcTemplate.update("INSERT INTO users (id,email,username,password) VALUES (?,?,?,'hash')",
                    player, renewalEmail(player), "Player " + day);
            long more = seedSummarySession(largePelada, largeSeason, LocalDate.of(2026, 2, day).toString(),
                    "REGULAR", "FINISHED", 1, 0);
            seedSummaryPlayer(more, player, 1, 1);
        }

        var transaction = new TransactionTemplate(transactionManager);
        Runnable captureSmall = () -> transaction.executeWithoutResult(status ->
                seasonSummaries.capture(peladas.findById(smallPelada).orElseThrow(), smallSeason));
        Runnable captureLarge = () -> transaction.executeWithoutResult(status ->
                seasonSummaries.capture(peladas.findById(largePelada).orElseThrow(), largeSeason));
        captureSmall.run();
        assertThat(queryCounter.statements(captureLarge)).isEqualTo(queryCounter.statements(captureSmall));

        NOW.set(Instant.parse("2026-04-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        Runnable readSmall = () -> assertThat(seasonSummaries
                .getSummary(smallPelada, smallSeason, renewalEmail(smallPelada)).awards().getFirst().winners()).hasSize(1);
        Runnable readLarge = () -> assertThat(seasonSummaries
                .getSummary(largePelada, largeSeason, renewalEmail(largePelada)).awards().getFirst().winners()).hasSize(20);
        readSmall.run();
        assertThat(queryCounter.statements(readLarge)).isEqualTo(queryCounter.statements(readSmall));

        jdbcTemplate.update("""
                UPDATE dailies SET champion_image = 'gallery-' || id || '.png' WHERE season_id IN (?,?)
                """, smallSeason, largeSeason);
        jdbcTemplate.update("""
                UPDATE pelada_seasons s SET highlight_photos = (
                    SELECT jsonb_agg(jsonb_build_object('awardType','ARTILHEIRO','userId',u.user_id,
                        'image',d.champion_image,'x',50,'y',50,'zoom',100))
                    FROM dailies d JOIN user_daily_stats u ON u.daily_id = d.id WHERE d.season_id = s.id
                ) WHERE s.id IN (?,?)
                """, smallSeason, largeSeason);
        assertThat(queryCounter.statements(readLarge)).isEqualTo(queryCounter.statements(readSmall));
    }

    @ParameterizedTest
    @CsvSource({"31501,true,true", "31502,true,false", "31503,false,true", "31504,false,false"})
    void publishesLancesOnceInEitherMode(long id, boolean automatic, boolean notifyMembers) throws Exception {
        long season = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2027-01-01");
        long member = id + 100;
        long otherSeason = seedRenewalPelada(member, "America/Recife", "2027-01-01", "2028-01-01");
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, member);
        String adminToken = renewalAdmin(id);
        String memberToken = renewalAdmin(member);
        String base = "/api/v1/peladas/" + id;
        String settings = base + "/lances/settings";

        mockMvc.perform(get(settings).header("Authorization", adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.autoPublish").value(true))
                .andExpect(jsonPath("$.notifyMembers").value(true));
        mockMvc.perform(get(settings).header("Authorization", memberToken)).andExpect(status().isForbidden());
        saveLancesSettings(settings, memberToken, false, false).andExpect(status().isForbidden());
        mockMvc.perform(put(settings).header("Authorization", adminToken).contentType(MediaType.APPLICATION_JSON)
                .content("{\"autoPublish\":false}")).andExpect(status().isBadRequest());
        saveLancesSettings(settings, adminToken, automatic, notifyMembers).andExpect(status().isOk())
                .andExpect(jsonPath("$.autoPublish").value(automatic))
                .andExpect(jsonPath("$.notifyMembers").value(notifyMembers));

        publishLances(base, season, memberToken).andExpect(status().isForbidden());
        publishLances(base, otherSeason, adminToken).andExpect(status().isNotFound());
        publishLances(base, season, adminToken).andExpect(status().isConflict());

        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        if (!automatic) {
            assertThat(lancesNoticeCount(season)).isZero();
            summary(id, season, adminToken).andExpect(status().isOk())
                    .andExpect(jsonPath("$.publishedAt").value(nullValue()));
            summary(id, season, memberToken).andExpect(status().isNoContent());
            mockMvc.perform(get(base + "/lances").header("Authorization", adminToken))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.editions[0].seasonId").value(season));
            mockMvc.perform(get(base + "/lances").header("Authorization", memberToken))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.editions").isEmpty());
            mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", memberToken))
                    .andExpect(status().isOk()).andExpect(jsonPath("$[*].lancesEdition").isEmpty());

            // Simultaneous replays return the same publication and leave one notice per member.
            NOW.set(Instant.parse("2027-01-01T03:05:00.123456789Z"));
            var start = new CountDownLatch(1);
            try (var workers = Executors.newFixedThreadPool(2)) {
                var first = workers.submit(() -> {
                    start.await();
                    return publishedEdition(base, season, adminToken);
                });
                var second = workers.submit(() -> {
                    start.await();
                    return publishedEdition(base, season, adminToken);
                });
                start.countDown();
                assertThat(first.get(10, TimeUnit.SECONDS)).isEqualTo(second.get(10, TimeUnit.SECONDS));
            }
        }

        String publishedAt = automatic ? NOW.get().toString() : "2027-01-01T03:05:00.123456Z";
        NOW.set(Instant.parse(publishedAt));
        summary(id, season, memberToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.publishedAt").value(publishedAt));
        mockMvc.perform(get(base + "/lances").header("Authorization", memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.editions[0].publishedAt").value(publishedAt));
        assertThat(lancesNoticeCount(season)).isEqualTo(notifyMembers ? 2 : 0);
        if (notifyMembers) {
            long noticeId = jdbcTemplate.queryForObject(
                    "SELECT id FROM notifications WHERE season_id = ? AND recipient_id = ?", Long.class, season, member);
            mockMvc.perform(get("/api/v1/notifications").header("Authorization", memberToken))
                    .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(noticeId))
                    .andExpect(jsonPath("$[0].type").value("LANCES_PUBLISHED"))
                    .andExpect(jsonPath("$[0].seasonId").value(season))
                    .andExpect(jsonPath("$[0].readAt").value(nullValue()));
            mockMvc.perform(post("/api/v1/notifications/{id}/read", noticeId).header("Authorization", adminToken))
                    .andExpect(status().isNotFound());
            mockMvc.perform(post("/api/v1/notifications/{id}/read", noticeId).header("Authorization", memberToken))
                    .andExpect(status().isNoContent());
            mockMvc.perform(get("/api/v1/notifications").header("Authorization", memberToken))
                    .andExpect(status().isOk()).andExpect(jsonPath("$[0].readAt").value(publishedAt));
        }

        NOW.set(Instant.parse("2027-01-01T03:10:00Z"));
        saveLancesSettings(settings, adminToken, true, !notifyMembers).andExpect(status().isOk());
        renewalService.closeAndRenewSeasons();
        publishLances(base, season, adminToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.publishedAt").value(publishedAt));
        assertThat(lancesNoticeCount(season)).isEqualTo(notifyMembers ? 2 : 0);
    }

    @Test
    void reenabledAutomationPublishesStoredDraftAndManualWritesRequireWritablePelada() throws Exception {
        long id = 31505;
        long season = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2027-01-01");
        String token = renewalAdmin(id);
        String base = "/api/v1/peladas/" + id;
        String settings = base + "/lances/settings";
        saveLancesSettings(settings, token, false, true).andExpect(status().isOk());

        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        assertThat(lancesNoticeCount(season)).isZero();
        jdbcTemplate.update("INSERT INTO pelada_subscriptions (pelada_id,kind,created_at,updated_at) VALUES (?,'PENDING',now(),now())", id);
        saveLancesSettings(settings, token, true, true).andExpect(status().isPaymentRequired());
        publishLances(base, season, token).andExpect(status().isPaymentRequired());
        jdbcTemplate.update("DELETE FROM pelada_subscriptions WHERE pelada_id = ?", id);
        saveLancesSettings(settings, token, true, true).andExpect(status().isOk());

        var start = new CountDownLatch(1);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var rollover = workers.submit(() -> {
                start.await();
                renewalService.closeAndRenewSeasons();
                return null;
            });
            var manual = workers.submit(() -> {
                start.await();
                return publishedEdition(base, season, token);
            });
            start.countDown();
            rollover.get(10, TimeUnit.SECONDS);
            assertThat(manual.get(10, TimeUnit.SECONDS)).contains(NOW.get().toString());
        }
        summary(id, season, token).andExpect(status().isOk()).andExpect(jsonPath("$.publishedAt").value(NOW.get().toString()));
        assertThat(lancesNoticeCount(season)).isEqualTo(1);
    }

    @Test
    void editionAppearanceIsScopedAndFilesFollowTheSavedEdition() throws Exception {
        long id = 31605;
        long member = 31606;
        long outsider = 31607;
        long season = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2027-01-01");
        long otherSeason = seedRenewalPelada(member, "America/Recife", "2027-01-01", "2028-01-01");
        long outsideSeason = seedRenewalPelada(outsider, "America/Recife", "2027-01-01", "2028-01-01");
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, member);
        String adminToken = renewalAdmin(id);
        String memberToken = renewalAdmin(member);
        String outsiderToken = renewalAdmin(outsider);
        String base = "/api/v1/peladas/" + id;
        String appearance = base + "/seasons/" + season + "/appearance";
        String upload = """
                {"title":"  Copa da firma  ","source":"UPLOAD","x":25,"y":70,"zoom":170}
                """;
        MockMultipartFile image = image();
        saveLancesSettings(base + "/lances/settings", adminToken, false, false).andExpect(status().isOk());
        updateAppearance(appearance, adminToken, upload, image).andExpect(status().isConflict());

        long daily = seedSummarySession(id, season, "2026-05-01", "REGULAR", "FINISHED", 1, 0);
        long foreignDaily = seedSummarySession(outsider, outsideSeason, "2027-05-01", "REGULAR", "FINISHED", 1, 0);
        long earlierSeason = jdbcTemplate.queryForObject("""
                INSERT INTO pelada_seasons(pelada_id, starts_on, ends_before, closed_at, summary, published_at)
                VALUES (?, '2025-01-01', '2026-01-01', now(), '{"sessions":0,"matches":0,"goals":0,"goalRecords":[],"playerRecords":[],"awards":[]}', now())
                RETURNING id
                """, Long.class, id);
        String galleryImage = files.uploadImage(image);
        String foreignImage = files.uploadImage(image);
        jdbcTemplate.update("UPDATE dailies SET champion_image = ? WHERE id = ?", galleryImage, daily);
        jdbcTemplate.update("UPDATE dailies SET champion_image = ? WHERE id = ?", foreignImage, foreignDaily);

        NOW.set(Instant.parse("2027-01-01T03:00:00Z"));
        renewalService.closeAndRenewSeasons();
        summary(id, season, adminToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value(nullValue()))
                .andExpect(jsonPath("$.cover").value(nullValue()));
        updateAppearance(appearance, memberToken, upload, image).andExpect(status().isForbidden());
        updateAppearance(base + "/seasons/" + otherSeason + "/appearance", adminToken, upload, image)
                .andExpect(status().isNotFound());
        updateAppearance(appearance, adminToken, upload.replace("Copa da firma", "x".repeat(33)), image)
                .andExpect(status().isBadRequest());
        updateAppearance(appearance, adminToken, upload.replace("170", "301"), image)
                .andExpect(status().isBadRequest());
        updateAppearance(appearance, adminToken, upload, new MockMultipartFile("file", "bad.png", "image/png", new byte[8]))
                .andExpect(status().isBadRequest());
        updateAppearance(appearance, adminToken, upload,
                new MockMultipartFile("file", "big.png", "image/png", new byte[5 * 1024 * 1024 + 1]))
                .andExpect(status().isBadRequest());
        jdbcTemplate.update("INSERT INTO pelada_subscriptions (pelada_id,kind,created_at,updated_at) VALUES (?,'PENDING',now(),now())", id);
        updateAppearance(appearance, adminToken, upload, image).andExpect(status().isPaymentRequired());
        jdbcTemplate.update("DELETE FROM pelada_subscriptions WHERE pelada_id = ?", id);

        AtomicReference<String> rolledBackFile = new AtomicReference<>();
        new TransactionTemplate(transactionManager).executeWithoutResult(transaction -> {
            var body = new LancesAppearanceRequest("Cancelada", CoverSource.UPLOAD, null, 50, 50, 100);
            String rolledBack = lances.customize(id, season, body, image, renewalEmail(id)).cover().image();
            assertThat(uploads.resolve(rolledBack)).exists();
            transaction.setRollbackOnly();
            rolledBackFile.set(rolledBack);
        });

        assertThat(uploads.resolve(rolledBackFile.get())).doesNotExist();
        updateAppearance(appearance, adminToken, upload, image).andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Copa da firma"))
                .andExpect(jsonPath("$.cover.x").value(25))
                .andExpect(jsonPath("$.cover.y").value(70))
                .andExpect(jsonPath("$.cover.zoom").value(170));
        String firstCover = coverImage(season);
        assertThat(uploads.resolve(firstCover)).exists();
        getCover(firstCover, adminToken).andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"));
        getCover(firstCover, memberToken).andExpect(status().isNotFound());
        getCover(firstCover, outsiderToken).andExpect(status().isNotFound());
        summary(id, season, memberToken).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].lancesEdition.seasonId").value(season))
                .andExpect(jsonPath("$[0].lancesEdition.title").value("Copa da firma"))
                .andExpect(jsonPath("$[0].lancesEdition.publishedAt").value(nullValue()))
                .andExpect(jsonPath("$[0].lancesEdition.cover.image").value(firstCover))
                .andExpect(jsonPath("$[0].lancesEdition.cover.x").value(25))
                .andExpect(jsonPath("$[0].lancesEdition.cover.y").value(70))
                .andExpect(jsonPath("$[0].lancesEdition.cover.zoom").value(170));
        String memberEdition = "$[?(@.id == " + id + ")].lancesEdition";
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath(memberEdition + ".seasonId", contains((int) earlierSeason)))
                .andExpect(jsonPath("$[*].lancesEdition", hasSize(1)))
                .andExpect(jsonPath(memberEdition + ".cover.image").isEmpty());
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", outsiderToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$[*].lancesEdition").isEmpty());
        mockMvc.perform(get("/api/v1/users/{id}/peladas", member).header("Authorization", adminToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$[*].lancesEdition").isEmpty());

        String gallery = """
                {"title":"Copa dos amigos","source":"GALLERY","dailyId":%d,"x":50,"y":50,"zoom":100}
                """;
        updateAppearance(appearance, adminToken, gallery.formatted(foreignDaily), null).andExpect(status().isNotFound());
        assertThat(coverImage(season)).isEqualTo(firstCover);
        updateAppearance(appearance, adminToken, gallery.formatted(daily), null).andExpect(status().isOk());
        String copiedCover = coverImage(season);
        assertThat(copiedCover).isNotIn(firstCover, galleryImage);
        assertThat(uploads.resolve(firstCover)).doesNotExist();
        assertThat(uploads.resolve(copiedCover)).hasSameBinaryContentAs(uploads.resolve(galleryImage));
        assertThat(coverImage(earlierSeason)).isNull();
        assertThat(coverImage(otherSeason)).isNull();
        assertThat(coverImage(outsideSeason)).isNull();

        publishLances(base, season, adminToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.cover.image").value(copiedCover));
        getCover(copiedCover, memberToken).andExpect(status().isOk());
        getCover(copiedCover, outsiderToken).andExpect(status().isNotFound());
        summary(id, season, memberToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Copa dos amigos"))
                .andExpect(jsonPath("$.cover.image").value(copiedCover));
        mockMvc.perform(get(base + "/lances").header("Authorization", memberToken)).andExpect(status().isOk())
                .andExpect(jsonPath("$.editions[0].cover.image").value(copiedCover));
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath(memberEdition + ".seasonId", contains((int) season)))
                .andExpect(jsonPath(memberEdition + ".cover.image", contains(copiedCover)));
        updateAppearance(appearance, adminToken, """
                {"title":"   ","source":"REMOVE","x":50,"y":50,"zoom":100}
                """, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value(nullValue()))
                .andExpect(jsonPath("$.cover").value(nullValue()));
        assertThat(uploads.resolve(copiedCover)).doesNotExist();
        assertThat(uploads.resolve(galleryImage)).exists();
        getCover(copiedCover, memberToken).andExpect(status().isNotFound());
    }

    @Test
    void highlightPhotosRespectTiesPrivacyAndRemovedGalleryMedia() throws Exception {
        long id = 31714;
        long member = 31715;
        long outsider = 31716;
        long season = seedRenewalPelada(id, "America/Recife", "2026-01-01", "2027-01-01");
        long foreignSeason = seedRenewalPelada(outsider, "America/Recife", "2026-01-01", "2027-01-01");
        jdbcTemplate.update("INSERT INTO users (id,email,username,password,email_verified_at) VALUES (?,?,?,'hash',now())",
                member, renewalEmail(member), "Tied player");
        jdbcTemplate.update("INSERT INTO pelada_members (pelada_id,user_id) VALUES (?,?)", id, member);
        String adminToken = renewalAdmin(id);
        String memberToken = renewalAdmin(member);
        String outsiderToken = renewalAdmin(outsider);
        String base = "/api/v1/peladas/" + id;
        long daily = seedSummarySession(id, season, "2026-05-01", "REGULAR", "FINISHED", 1, 0);
        long foreignDaily = seedSummarySession(outsider, foreignSeason, "2026-05-01", "REGULAR", "FINISHED", 1, 0);
        String original = files.uploadImage(image());
        String foreignImage = files.uploadImage(image());
        String profileImage = files.uploadImage(image());
        String foreignProfile = files.uploadImage(image());
        jdbcTemplate.update("UPDATE users SET image = ? WHERE id = ?", profileImage, member);
        jdbcTemplate.update("UPDATE users SET image = ? WHERE id = ?", foreignProfile, outsider);
        jdbcTemplate.update("UPDATE dailies SET champion_image = ? WHERE id = ?", foreignImage, foreignDaily);
        String selection = """
                {"awardType":"ARTILHEIRO","userId":%d,"dailyId":%d,"image":"%s","x":25,"y":70,"zoom":170}
                """.formatted(member, daily, original);
        String automatic = """
                {"awardType":"ARTILHEIRO","userId":%d,"x":50,"y":50,"zoom":100}
                """.formatted(member);
        updateHighlight(base, season, adminToken, automatic).andExpect(status().isConflict());

        String snapshot = """
                {"sessions":1,"matches":1,"goals":1,"goalRecords":[],"playerRecords":[],"awards":[
                    {"type":"ARTILHEIRO","winners":[{"userId":%d,"count":1},{"userId":%d,"count":1}]},
                    {"type":"GARCOM","winners":[{"userId":%d,"count":1}]},
                    {"type":"PUSKAS","winners":[{"userId":%d,"count":1}]}
                ]}
                """.formatted(member, id, member, outsider);
        jdbcTemplate.update("UPDATE pelada_seasons SET closed_at = now(), summary = ?::jsonb WHERE id = ?", snapshot, season);
        long earlier = jdbcTemplate.queryForObject("""
                INSERT INTO pelada_seasons(pelada_id, starts_on, ends_before, closed_at, summary, published_at)
                VALUES (?, '2025-01-01', '2026-01-01', now(), ?::jsonb, now()) RETURNING id
                """, Long.class, id, snapshot);
        summary(id, season, adminToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.awards[0].winners[0].profileImage").value(profileImage))
                .andExpect(jsonPath("$.awards[0].winners[0].photo").value(nullValue()))
                .andExpect(jsonPath("$.awards[2].winners[0].profileImage").value(nullValue()));
        getCover(foreignProfile, adminToken).andExpect(status().isNotFound());
        updateHighlight(base, season, adminToken, automatic).andExpect(status().isNoContent());
        updateHighlight(base, season, adminToken, selection).andExpect(status().isNotFound());
        jdbcTemplate.update("UPDATE dailies SET champion_image = ? WHERE id = ?", original, daily);

        updateHighlight(base, season, memberToken, selection).andExpect(status().isForbidden());
        updateHighlight(base, season, outsiderToken, selection).andExpect(status().isForbidden());
        updateHighlight(base, foreignSeason, adminToken, selection).andExpect(status().isNotFound());
        updateHighlight(base, season, adminToken, selection.replace("ARTILHEIRO", "PUSKAS")).andExpect(status().isNotFound());
        updateHighlight(base, season, adminToken, selection.replace("170", "301")).andExpect(status().isBadRequest());
        updateHighlight(base, season, adminToken, selection.replace(original, foreignImage)
                .replace("\"dailyId\":" + daily, "\"dailyId\":" + foreignDaily)).andExpect(status().isNotFound());
        jdbcTemplate.update("INSERT INTO pelada_subscriptions (pelada_id,kind,created_at,updated_at) VALUES (?,'PENDING',now(),now())", id);
        updateHighlight(base, season, adminToken, selection).andExpect(status().isPaymentRequired());
        jdbcTemplate.update("DELETE FROM pelada_subscriptions WHERE pelada_id = ?", id);

        byte[] originalBytes = Files.readAllBytes(uploads.resolve(original));
        updateHighlight(base, season, adminToken, selection).andExpect(status().isNoContent());
        summary(id, season, memberToken).andExpect(status().isNoContent());
        getCover(original, outsiderToken).andExpect(status().isNotFound());
        getCover(original, memberToken).andExpect(status().isOk()); // Independent session gallery permission.
        getCover(foreignImage, adminToken).andExpect(status().isNotFound());
        publishLances(base, season, adminToken).andExpect(status().isOk());
        summary(id, season, memberToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.awards[0].winners[0].photo.image").value(original))
                .andExpect(jsonPath("$.awards[0].winners[0].photo.x").value(25))
                .andExpect(jsonPath("$.awards[0].winners[0].photo.y").value(70))
                .andExpect(jsonPath("$.awards[0].winners[0].photo.zoom").value(170))
                .andExpect(jsonPath("$.awards[0].winners[1].photo").value(nullValue()))
                .andExpect(jsonPath("$.awards[1].winners[0].photo").value(nullValue()));
        summary(id, earlier, memberToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.awards[0].winners[0].photo").value(nullValue()));
        assertThat(Files.readAllBytes(uploads.resolve(original))).isEqualTo(originalBytes);

        jdbcTemplate.update("UPDATE dailies SET champion_image = NULL WHERE id = ?", daily);
        getCover(original, adminToken).andExpect(status().isNotFound());
        updateHighlight(base, season, adminToken, selection).andExpect(status().isNotFound());
        summary(id, season, memberToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.awards[0].winners[0].photo").value(nullValue()))
                .andExpect(jsonPath("$.awards[0].winners[0].photoUnavailable").value(true))
                .andExpect(jsonPath("$.awards[0].winners[0].profileImage").value(profileImage));
        updateHighlight(base, season, adminToken, automatic).andExpect(status().isNoContent());
        summary(id, season, memberToken).andExpect(status().isOk())
                .andExpect(jsonPath("$.awards[0].winners[0].photoUnavailable").value(false));
    }

    private ResultActions updateHighlight(String base, long season, String token, String body) throws Exception {
        return mockMvc.perform(put(base + "/seasons/{id}/highlight-photo", season).header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String coverImage(long season) {
        return jdbcTemplate.queryForObject("SELECT cover_image FROM pelada_seasons WHERE id = ?", String.class, season);
    }

    private ResultActions getCover(String image, String token) throws Exception {
        return mockMvc.perform(get("/api/v1/files/{image}", image).header("Authorization", token));
    }

    private ResultActions updateAppearance(String path, String token, String json, MockMultipartFile image) throws Exception {
        var request = multipart(HttpMethod.PUT, path)
                .file(new MockMultipartFile("appearance", "", "application/json", json.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        if (image != null) request.file(image);
        return mockMvc.perform(request.header("Authorization", token));
    }

    private static MockMultipartFile image() throws Exception {
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(16, 12, BufferedImage.TYPE_INT_RGB), "png", bytes);
        return new MockMultipartFile("file", "cover.png", "image/png", bytes.toByteArray());
    }

    private int lancesNoticeCount(long season) {
        return jdbcTemplate.queryForObject("SELECT count(*) FROM notifications WHERE season_id = ?", Integer.class, season);
    }

    private ResultActions saveLancesSettings(String path, String token, boolean automatic, boolean notify) throws Exception {
        return mockMvc.perform(put(path).header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"autoPublish\":%s,\"notifyMembers\":%s}".formatted(automatic, notify)));
    }

    private String publishedEdition(String base, long season, String token) throws Exception {
        return publishLances(base, season, token).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    private ResultActions publishLances(String base, long season, String token) throws Exception {
        return mockMvc.perform(post(base + "/seasons/{id}/publish", season).header("Authorization", token));
    }

    private ResultActions summary(long id, long season, String token) throws Exception {
        var request = get("/api/v1/peladas/{id}/seasons/{seasonId}/summary", id, season);
        if (token != null) request.header("Authorization", token);
        return mockMvc.perform(request);
    }

    private long seedSummarySession(long pelada, Long season, String date, String kind, String status,
                                    Integer team1Score, Integer team2Score) {
        long daily = jdbcTemplate.queryForObject("""
                INSERT INTO dailies (pelada_id,daily_date,daily_time,status,is_finished,created_at,season_kind,season_id)
                VALUES (?,?,'23:45',?,?,now(),?,?) RETURNING id
                """, Long.class, pelada, LocalDate.parse(date), status, status.equals("FINISHED"), kind, season);
        long team1 = jdbcTemplate.queryForObject("INSERT INTO teams (daily_id,name) VALUES (?,'A') RETURNING id",
                Long.class, daily);
        long team2 = jdbcTemplate.queryForObject("INSERT INTO teams (daily_id,name) VALUES (?,'B') RETURNING id",
                Long.class, daily);
        jdbcTemplate.update("INSERT INTO matches (daily_id,team1_id,team2_id,team1score,team2score) VALUES (?,?,?,?,?)",
                daily, team1, team2, team1Score, team2Score);
        return daily;
    }

    private void seedSummaryPlayer(long daily, long player, int goals, int matches) {
        jdbcTemplate.update("""
                INSERT INTO user_daily_stats (daily_id,user_id,goals,assists,matches_played,wins,won_session)
                VALUES (?,?,?,0,?,0,false)
                """, daily, player, goals, matches);
    }

    private void seedStatistics(long peladaId, long userId, String date, String kind, Long seasonId, Long pending, int goals) {
        long daily = jdbcTemplate.queryForObject("""
                INSERT INTO dailies (pelada_id,daily_date,daily_time,status,is_finished,created_at,
                                    season_kind,season_id,preseason_after_id)
                VALUES (?,?,'20:00','FINISHED',true,now(),?,?,?) RETURNING id
                """, Long.class, peladaId, LocalDate.parse(date), kind, seasonId, pending);
        jdbcTemplate.update("""
                INSERT INTO user_daily_stats (daily_id,user_id,goals,assists,matches_played,wins,won_session)
                VALUES (?,?,?,1,2,2,true)
                """, daily, userId, goals);
        long award = jdbcTemplate.queryForObject("INSERT INTO daily_awards (daily_id) VALUES (?) RETURNING id",
                Long.class, daily);
        jdbcTemplate.update("INSERT INTO daily_award_puskas (daily_award_id,user_id) VALUES (?,?)", award, userId);
    }

    private long seasonalStatisticsStatements(String base, String token, long season) {
        return queryCounter.statements(() -> {
            for (String path : List.of("/ranking", "/attendance", "/awards")) {
                try {
                    mockMvc.perform(get(base + path).header("Authorization", token).param("seasonId", Long.toString(season)))
                            .andExpect(status().isOk());
                } catch (Exception error) {
                    throw new AssertionError(error);
                }
            }
        });
    }

    private void createDaily(long id, String date) throws Exception {
        mockMvc.perform(post("/api/v1/peladas/{id}/dailies", id).header("Authorization", renewalAdmin(id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dailyDate\":\"%s\",\"dailyTime\":\"19:00\"}".formatted(date)))
                .andExpect(status().isCreated());
    }

    private int setInterseasonPolicy(long id, String token, String policy) throws Exception {
        return mockMvc.perform(put("/api/v1/peladas/{id}/interseason-policy", id).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"interseasonPolicy\":\"%s\"}".formatted(policy)))
                .andReturn().getResponse().getStatus();
    }

    private void assertAssignment(long id, String date, String kind, Long seasonId, Long pendingAfterId) {
        assertThat(jdbcTemplate.queryForMap("""
                SELECT season_kind, season_id, preseason_after_id FROM dailies WHERE pelada_id = ? AND daily_date = ?
                """, id, LocalDate.parse(date)))
                .containsEntry("season_kind", kind)
                .containsEntry("season_id", seasonId)
                .containsEntry("preseason_after_id", pendingAfterId);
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
