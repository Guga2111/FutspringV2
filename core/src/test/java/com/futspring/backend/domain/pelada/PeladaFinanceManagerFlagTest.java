package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.daily.attendance.DailyAttendance;
import com.futspring.backend.domain.daily.attendance.DailyAttendanceRepository;
import com.futspring.backend.domain.finance.account.FinanceManager;
import com.futspring.backend.domain.finance.account.FinanceManagerRepository;
import com.futspring.backend.domain.pelada.summary.SeasonSummary;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import com.futspring.backend.support.BaseIntegrationTest;
import com.futspring.backend.support.QueryCounter;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// isFinanceManager on the pelada lists: the caller's own designation, never derived from admin/creator
class PeladaFinanceManagerFlagTest extends BaseIntegrationTest {

    @Autowired private UserRepository userRepository;
    @Autowired private PeladaRepository peladaRepository;
    @Autowired private PeladaSeasonRepository seasonRepository;
    @Autowired private Clock clock;
    @Autowired private FinanceManagerRepository financeManagerRepository;
    @Autowired private PeladaService peladaService;
    @Autowired private DailyRepository dailyRepository;
    @Autowired private DailyAttendanceRepository attendanceRepository;
    @Autowired private QueryCounter queryCounter;
    @Autowired private EntityManager entityManager;

    private User creator;
    private User manager;
    private User member;

    @BeforeEach
    void setUp() {
        creator = user("fm-creator");
        manager = user("fm-manager");
        member = user("fm-member");
    }

    @Test
    void myPeladas_flagsOnlyTheResponsaveis() throws Exception {
        Pelada pelada = pelada("Com caixa");
        designate(pelada, manager);

        // the creator is an admin but not a responsável here
        expectFlag(creator, "/api/v1/peladas/my", true, false);
        expectFlag(manager, "/api/v1/peladas/my", false, true);
        expectFlag(member, "/api/v1/peladas/my", false, false);
    }

    @Test
    void sharedPeladas_flagTheCaller() throws Exception {
        Pelada pelada = pelada("Compartilhada");
        designate(pelada, manager);

        expectFlag(manager, "/api/v1/users/" + member.getId() + "/peladas", false, true);
        expectFlag(member, "/api/v1/users/" + manager.getId() + "/peladas", false, false);
    }

    @Test
    void myPeladas_runsAConstantNumberOfStatements() {
        for (int i = 0; i < 2; i++) createUpcomingPelada("Pequena " + i);
        long few = statementsOfMyPeladas(manager);
        for (int i = 0; i < 18; i++) createUpcomingPelada("Grande " + i);
        long many = statementsOfMyPeladas(manager);

        assertThat(many).isEqualTo(few);
    }

    @Test
    void homeEditionsAndRenewalNoticesUseTheSameNumberOfQueriesForTwoOrTwentyPeladas() {
        for (int i = 0; i < 2; i++) createPeladaWithRenewal("Pequena " + i);
        long few = statementsOfMyPeladas(creator);
        for (int i = 0; i < 18; i++) createPeladaWithRenewal("Grande " + i);
        long many = statementsOfMyPeladas(creator);

        assertThat(many).isEqualTo(few);
        assertThat(peladaService.getMyPeladas(creator.getEmail())).hasSize(20)
                .allSatisfy(p -> {
                    assertThat(p.seasonRenewal()).isNotNull();
                    assertThat(p.lancesEdition()).isNotNull();
                });
        assertThat(peladaService.getSharedPeladas(member.getId(), creator.getEmail())).hasSize(20)
                .allSatisfy(p -> {
                    assertThat(p.seasonRenewal()).isNull();
                    assertThat(p.lancesEdition()).isNull();
                });
    }

    private void createPeladaWithRenewal(String name) {
        Pelada pelada = pelada(name);
        LocalDate today = PeladaSeasonRenewalService.localDay(pelada, clock.instant());
        seasonRepository.save(PeladaSeason.successor(pelada, today, today, false));
        var previous = PeladaSeason.first(pelada, today.minusYears(1), today.minusDays(1));
        previous.close(clock.instant());
        previous.recordSummary(new SeasonSummary(0, 0, 0, List.of(), List.of(), List.of()));
        seasonRepository.save(previous);
    }

    @Test
    void confirmationPreviewIsBoundedAndOrderedAndOtherPeladasAreOmitted() throws Exception {
        Pelada shared = pelada("Compartilhada");
        User fourth = user("fm-fourth");
        shared.getMembers().add(fourth);
        Daily daily = daily(shared);
        for (User player : Set.of(creator, manager, member)) {
            attendanceRepository.save(new DailyAttendance(daily, player, Instant.EPOCH));
        }
        attendanceRepository.save(new DailyAttendance(daily, fourth, Instant.EPOCH.plusSeconds(1)));

        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", bearerToken(manager.getId(), manager.getEmail())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nextDaily.confirmedCount").value(4))
                .andExpect(jsonPath("$[0].nextDaily.confirmedPreview.length()").value(3))
                .andExpect(jsonPath("$[0].nextDaily.confirmedPreview[0].id").value(creator.getId()))
                .andExpect(jsonPath("$[0].nextDaily.confirmedPreview[2].id").value(member.getId()))
                .andExpect(jsonPath("$[0].nextDaily.confirmedPreview[0].email").doesNotExist());

        User outsider = user("fm-outsider");
        mockMvc.perform(get("/api/v1/peladas/my").header("Authorization", bearerToken(outsider.getId(), outsider.getEmail())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    private void createUpcomingPelada(String name) {
        Pelada pelada = pelada(name);
        designate(pelada, manager);
        attendanceRepository.save(new DailyAttendance(daily(pelada), creator, Instant.EPOCH));
    }

    private Daily daily(Pelada pelada) {
        return dailyRepository.save(Daily.builder().pelada(pelada).dailyDate(LocalDate.now().plusDays(7))
                .dailyTime("18:00").build());
    }

    private long statementsOfMyPeladas(User caller) {
        entityManager.flush();
        entityManager.clear();
        peladaService.getMyPeladas(caller.getEmail()); // warm-up
        entityManager.clear();
        return queryCounter.statements(() -> peladaService.getMyPeladas(caller.getEmail()));
    }

    private void expectFlag(User caller, String path, boolean isAdmin, boolean isFinanceManager) throws Exception {
        mockMvc.perform(get(path).header("Authorization", bearerToken(caller.getId(), caller.getEmail())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].isAdmin").value(isAdmin))
                .andExpect(jsonPath("$[0].isFinanceManager").value(isFinanceManager));
    }

    private User user(String name) {
        return userRepository.save(User.builder().emailVerifiedAt(Instant.EPOCH).email(name + "@test.com")
                .username(name).password("hash").build());
    }

    private Pelada pelada(String name) {
        return peladaRepository.save(Pelada.builder().name(name).dayOfWeek("FRIDAY").timeOfDay("18:00")
                .duration(2f).creator(creator).members(new HashSet<>(Set.of(creator, manager, member)))
                .admins(new HashSet<>(Set.of(creator))).numberOfTeams(2).playersPerTeam(5).build());
    }

    private void designate(Pelada pelada, User user) {
        FinanceManager row = new FinanceManager();
        row.setPeladaId(pelada.getId());
        row.setUserId(user.getId());
        financeManagerRepository.save(row);
    }
}
