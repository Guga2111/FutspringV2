package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.domain.stats.model.DailyAward;
import com.futspring.backend.domain.stats.model.DailyAwardRepository;
import com.futspring.backend.domain.stats.model.UserDailyStats;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import com.futspring.backend.support.BaseIntegrationTest;
import com.futspring.backend.support.QueryCounter;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HomeSessionsTest extends BaseIntegrationTest {
    private static final String PATH = "/api/v1/users/me/home-sessions";
    private static final LocalDate DATE = LocalDate.of(2026, 11, 4);

    @Autowired private UserRepository users;
    @Autowired private PeladaRepository peladas;
    @Autowired private DailyRepository dailies;
    @Autowired private UserDailyStatsRepository dailyStats;
    @Autowired private DailyAwardRepository awards;
    @Autowired private StatsService statsService;
    @Autowired private EntityManager entityManager;
    @Autowired private QueryCounter queryCounter;

    @Test
    void onlyReturnsPersonalHistoryAndOnlyShowsSessionDetailsForCurrentMemberships() throws Exception {
        User caller = user("home-caller");
        User other = user("home-other");
        Pelada current = pelada(other, caller);
        Pelada former = pelada(other);
        for (int day = 9; day > 0; day--) {
            played(caller, current, DATE.minusDays(day), DailyStatus.FINISHED, null);
        }
        Daily last = played(caller, current, DATE, DailyStatus.FINISHED, "champions.webp");
        awards.save(DailyAward.builder().daily(last).puskasWinners(List.of(other)).artilheiroWinners(List.of(caller, other)).build());

        Daily newerFormer = played(caller, former, DATE.plusDays(1), DailyStatus.FINISHED, "former.webp");
        played(other, current, DATE.plusDays(2), DailyStatus.FINISHED, "other.webp");
        played(caller, current, DATE.plusDays(3), DailyStatus.IN_COURSE, null);
        entityManager.flush();
        entityManager.clear();

        mockMvc.perform(get(PATH).header("Authorization", bearerToken(caller.getId(), caller.getEmail())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recent.length()").value(8))
                .andExpect(jsonPath("$.recent[0].date").value(DATE.minusDays(6).toString()))
                .andExpect(jsonPath("$.recent[7].id").value(newerFormer.getId()))
                .andExpect(jsonPath("$.recent[7].championImage").doesNotExist())
                .andExpect(jsonPath("$.last.id").value(last.getId()))
                .andExpect(jsonPath("$.last.championImage").value("champions.webp"))
                .andExpect(jsonPath("$.last.wonSession").value(true))
                .andExpect(jsonPath("$.last.wins").value(3))
                .andExpect(jsonPath("$.last.matchesPlayed").value(4))
                .andExpect(jsonPath("$.last.goals").value(2))
                .andExpect(jsonPath("$.last.assists").value(1))
                .andExpect(jsonPath("$.last.awards.artilheiro.length()").value(2))
                .andExpect(jsonPath("$.last.awards.puskas[0].id").value(other.getId()))
                .andExpect(jsonPath("$.last.awards.puskas[0].email").doesNotExist());
    }

    @Test
    void requiresAuthenticationAndSupportsEmptyHistory() throws Exception {
        mockMvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        User caller = user("home-empty");
        mockMvc.perform(get(PATH).header("Authorization", bearerToken(caller.getId(), caller.getEmail())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recent").isEmpty())
                .andExpect(jsonPath("$.last").doesNotExist());
    }

    @Test
    void queryCountIsConstantAsHistoryAndAwardWinnersGrow() {
        User caller = user("home-query");
        Pelada pelada = pelada(caller);
        Daily last = played(caller, pelada, DATE, DailyStatus.FINISHED, null);
        DailyAward award = awards.save(DailyAward.builder().daily(last)
                .puskasWinners(new java.util.ArrayList<>(List.of(caller))).build());
        long few = statements(caller);

        for (int i = 1; i <= 15; i++) {
            played(caller, pelada, DATE.minusDays(i), DailyStatus.FINISHED, null);
            awards.getReferenceById(award.getId()).getPuskasWinners().add(user("home-winner-" + i));
        }
        assertThat(statements(caller)).isEqualTo(few);
    }

    private long statements(User caller) {
        entityManager.flush();
        entityManager.clear();
        return queryCounter.statements(() -> statsService.getHomeSessions(caller.getEmail()));
    }

    private User user(String name) {
        return users.save(User.builder().username(name).email(name + "@example.test").password("hash")
                .emailVerifiedAt(Instant.EPOCH).build());
    }

    private Pelada pelada(User creator, User... members) {
        Set<User> all = new HashSet<>(List.of(members));
        all.add(creator);
        return peladas.save(Pelada.builder().name("Pelada da Home").creator(creator).members(all)
                .admins(new HashSet<>(Set.of(creator))).dayOfWeek("WEDNESDAY").timeOfDay("21:00").duration(2f)
                .numberOfTeams(2).playersPerTeam(5).build());
    }

    private Daily played(User player, Pelada pelada, LocalDate date, DailyStatus status, String photo) {
        Daily daily = dailies.save(Daily.builder().pelada(pelada).dailyDate(date).dailyTime("21:00")
                .status(status).isFinished(status == DailyStatus.FINISHED).championImage(photo).build());
        dailyStats.save(UserDailyStats.builder().daily(daily).user(player).goals(2).assists(1)
                .wins(3).matchesPlayed(4).wonSession(true).build());
        return daily;
    }
}
