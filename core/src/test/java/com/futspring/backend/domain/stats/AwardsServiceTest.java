package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.award.AwardType;
import com.futspring.backend.domain.pelada.PeladaSeasonCatalog;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import com.futspring.backend.domain.stats.dto.PeladaAwardsDTO;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository.SeasonTotals;
import com.futspring.backend.domain.stats.model.DailyAwardRepository;
import com.futspring.backend.support.MembershipStubs;
import com.futspring.backend.domain.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AwardsServiceTest {

    @Mock
    PeladaRepository peladaRepository;
    @Mock
    UserAuthenticationHelper userAuthHelper;
    @Mock
    DailyAwardRepository dailyAwardRepository;

    @Mock
    PeladaSeasonCatalog seasons;

    @Mock
    UserDailyStatsRepository stats;
    @Mock
    DailyRepository dailies;

    AwardsService awardsService;

    User admin;
    User player1;
    User player2;
    User outsider;
    Pelada pelada;

    @BeforeEach
    void setUp() {
        awardsService = new AwardsService(peladaRepository, userAuthHelper, new PeladaAccessHelper(peladaRepository), dailyAwardRepository, seasons, stats, dailies);

        admin = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(1L).email("admin@example.com").username("admin").password("hash").build();
        player1 = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(2L).email("player1@example.com").username("player1").password("hash").build();
        player2 = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(3L).email("player2@example.com").username("player2").password("hash").build();
        outsider = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(4L).email("out@example.com").username("out").password("hash").build();

        pelada = Pelada.builder()
                .id(10L)
                .name("Pelada")
                .dayOfWeek("FRIDAY")
                .timeOfDay("18:00")
                .duration(2f)
                .members(new HashSet<>(Set.of(admin, player1, player2)))
                .admins(new HashSet<>(Set.of(admin)))
                .build();
        MembershipStubs.stubMembership(peladaRepository, pelada);
    }

    @Test
    void getAwards_defaultsToGoalsAndAssists() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
        when(dailyAwardRepository.countWinnersByPelada(10L)).thenReturn(List.of());

        PeladaAwardsDTO result = awardsService.getAwards(10L, null, "admin@example.com");

        assertThat(result.totalCategories()).isEqualTo(2);
        assertThat(result.categories()).extracting(PeladaAwardsDTO.AwardCategoryDTO::type)
                .containsExactly("ARTILHEIRO", "GARCOM");
    }

    @Test
    void getAwards_emptyPeladaWithEveryCategoryHasNoWinners() {
        pelada.setAwardMask(AwardType.maskOf(List.of(AwardType.values())));
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
        when(dailies.summarizeAttendance(10L, 0L)).thenReturn(mock(DailyRepository.AttendancePeriod.class));

        PeladaAwardsDTO result = awardsService.getAwards(10L, null, "admin@example.com");

        assertThat(result.totalCategories()).isEqualTo(8);
        assertThat(result.totalAwardsDistributed()).isZero();
        assertThat(result.categories()).allSatisfy(cat -> assertThat(cat.topWinners()).isEmpty());
    }

    @Test
    void getAwards_usesSportingTotalsAndKeepsTiesAndRecordedChoices() {
        pelada.setAwardMask(AwardType.maskOf(List.of(AwardType.values())));
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
        List<SeasonTotals> totals = List.of(totals(admin, 5, 1, 2, 3, 1),
                totals(player1, 2, 4, 4, 3, 0), totals(player2, 3, 3, 4, 2, 2));
        when(stats.aggregateSeason(10L, 0L, null)).thenReturn(totals);
        var period = mock(DailyRepository.AttendancePeriod.class);
        when(period.getTotal()).thenReturn(4L);
        when(dailies.summarizeAttendance(10L, 0L)).thenReturn(period);
        when(dailyAwardRepository.countWinnersByPelada(10L)).thenReturn(List.of(
                new Object[]{"ARTILHEIRO", 2L, "player1", null, 5L},
                new Object[]{"PUSKAS", 2L, "player1", null, 2L},
                new Object[]{"PUSKAS", 3L, "player2", null, 2L},
                new Object[]{"BOLA_MURCHA", 1L, "admin", null, 1L}));

        PeladaAwardsDTO result = awardsService.getAwards(10L, null, "admin@example.com");

        assertThat(result.totalAwardsDistributed()).isEqualTo(10);
        assertThat(category(result, AwardType.ARTILHEIRO)).extracting(PeladaAwardsDTO.AwardWinnerDTO::userId)
                .containsExactly(1L, 3L, 2L);
        assertThat(category(result, AwardType.GARCOM)).extracting(PeladaAwardsDTO.AwardWinnerDTO::count)
                .containsExactly(4, 3, 1);
        assertThat(category(result, AwardType.PLAYMAKER)).extracting(PeladaAwardsDTO.AwardWinnerDTO::count)
                .containsExactly(6, 6, 6);
        assertThat(category(result, AwardType.MAIOR_VENCEDOR)).extracting(PeladaAwardsDTO.AwardWinnerDTO::userId)
                .containsExactly(2L, 3L, 1L);
        assertThat(category(result, AwardType.REI_DA_PELADA)).extracting(PeladaAwardsDTO.AwardWinnerDTO::userId)
                .containsExactly(3L, 1L);
        assertThat(category(result, AwardType.MAIS_PRESENTE)).extracting(PeladaAwardsDTO.AwardWinnerDTO::attendancePercentage)
                .containsExactly(75, 75, 50);
        assertThat(category(result, AwardType.PUSKAS)).extracting(PeladaAwardsDTO.AwardWinnerDTO::count)
                .containsExactly(2, 2);
        assertThat(category(result, AwardType.BOLA_MURCHA)).extracting(PeladaAwardsDTO.AwardWinnerDTO::userId)
                .containsExactly(1L);
    }

    private static List<PeladaAwardsDTO.AwardWinnerDTO> category(PeladaAwardsDTO result, AwardType type) {
        return result.categories().stream().filter(category -> category.type().equals(type.name()))
                .findFirst().orElseThrow().topWinners();
    }

    private static SeasonTotals totals(User user, long goals, long assists, long wins, long sessions, long titles) {
        SeasonTotals totals = mock(SeasonTotals.class);
        when(totals.getUserId()).thenReturn(user.getId());
        when(totals.getUsername()).thenReturn(user.getUsername());
        when(totals.getGoals()).thenReturn(goals);
        when(totals.getAssists()).thenReturn(assists);
        when(totals.getMatchWins()).thenReturn(wins);
        when(totals.getSessions()).thenReturn(sessions);
        when(totals.getSessionWins()).thenReturn(titles);
        return totals;
    }

    @Test
    void getAwards_callerNotFound_throwsUnauthorized() {
        when(userAuthHelper.getAuthenticatedUser("ghost@example.com")).thenThrow(new AppException(HttpStatus.NOT_FOUND, "User not found"));

        assertThatThrownBy(() -> awardsService.getAwards(10L, null, "ghost@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void getAwards_peladaNotFound_throwsNotFound() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> awardsService.getAwards(999L, null, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void getAwards_callerNotMember_throwsForbidden() {
        when(userAuthHelper.getAuthenticatedUser("out@example.com")).thenReturn(outsider);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));

        assertThatThrownBy(() -> awardsService.getAwards(10L, null, "out@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
    }

}
