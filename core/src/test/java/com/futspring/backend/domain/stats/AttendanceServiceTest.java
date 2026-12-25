package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.PeladaSeasonCatalog;
import com.futspring.backend.domain.pelada.member.PeladaMensalistaRepository;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.domain.stats.dto.PeladaAttendanceDTO;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import com.futspring.backend.support.MembershipStubs;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AttendanceServiceTest {

    @Mock
    PeladaRepository peladaRepository;
    @Mock
    UserAuthenticationHelper userAuthHelper;
    @Mock
    DailyRepository dailyRepository;
    @Mock
    UserDailyStatsRepository userDailyStatsRepository;
    @Mock
    PeladaMensalistaRepository mensalistaRepository;

    @Mock
    PeladaSeasonCatalog seasons;

    AttendanceService attendanceService;

    User ana;
    User bruno;
    User carla;
    User outsider;
    Pelada pelada;

    @BeforeEach
    void setUp() {
        attendanceService = new AttendanceService(peladaRepository, userAuthHelper,
                new PeladaAccessHelper(peladaRepository), dailyRepository, userDailyStatsRepository, mensalistaRepository,
                java.time.Clock.fixed(java.time.Instant.parse("2026-11-15T01:00:00Z"), java.time.ZoneOffset.UTC), seasons);

        ana = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(1L).email("ana@example.com").username("ana").password("hash").build();
        bruno = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(2L).email("bruno@example.com").username("Bruno").password("hash").build();
        carla = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(3L).email("carla@example.com").username("carla").password("hash").build();
        outsider = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(4L).email("out@example.com").username("out").password("hash").build();

        pelada = Pelada.builder()
                .id(10L)
                .name("Pelada")
                .dayOfWeek("FRIDAY")
                .timeOfDay("18:00")
                .duration(2f)
                .members(new HashSet<>(Set.of(ana, bruno, carla)))
                .admins(new HashSet<>(Set.of(ana)))
                .build();
        MembershipStubs.stubMembership(peladaRepository, pelada);
    }

    private void stubCaller(User caller) {
        when(userAuthHelper.getAuthenticatedUser(caller.getEmail())).thenReturn(caller);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
    }

    @Test
    void getAttendanceRanking_usesThePeladasDayAheadOfUtc() {
        stubCaller(ana);
        pelada.setTimeZone("Pacific/Kiritimati");

        PeladaAttendanceDTO result = attendanceService.getAttendanceRanking(10L, null, ana.getEmail());

        assertThat(result.to()).isEqualTo(LocalDate.of(2026, 11, 15));
        assertThat(result.from()).isEqualTo(LocalDate.of(2026, 5, 15));
        verify(dailyRepository).countByPeladaAndStatusInRange(10L, DailyStatus.FINISHED,
                result.from(), result.to());
        verify(userDailyStatsRepository).countAttendanceByUser(10L, DailyStatus.FINISHED,
                result.from(), result.to());
    }

    @Test
    void getAttendanceRanking_computesRatesOverTheLastSixMonthsAndSorts() {
        stubCaller(ana);
        LocalDate to = LocalDate.of(2026, 11, 14);
        LocalDate from = to.minusMonths(6);
        when(dailyRepository.countByPeladaAndStatusInRange(10L, DailyStatus.FINISHED, from, to))
                .thenReturn(4L);
        when(userDailyStatsRepository.countAttendanceByUser(10L, DailyStatus.FINISHED, from, to))
                .thenReturn(List.of(new Object[]{1L, 2L}, new Object[]{2L, 4L}));

        PeladaAttendanceDTO result = attendanceService.getAttendanceRanking(10L, null, "ana@example.com");

        assertThat(result.from()).isEqualTo(from);
        assertThat(result.to()).isEqualTo(to);
        assertThat(result.totalSessions()).isEqualTo(4);
        assertThat(result.rows()).extracting(PeladaAttendanceDTO.Row::userId).containsExactly(2L, 1L, 3L);
        assertThat(result.rows()).extracting(PeladaAttendanceDTO.Row::sessionsAttended).containsExactly(4L, 2L, 0L);
        assertThat(result.rows()).extracting(PeladaAttendanceDTO.Row::rate).containsExactly(1.0, 0.5, 0.0);
    }

    @Test
    void getAttendanceRanking_tiesAreOrderedByUsername() {
        stubCaller(ana);
        when(dailyRepository.countByPeladaAndStatusInRange(eq(10L), eq(DailyStatus.FINISHED), any(), any()))
                .thenReturn(2L);
        when(userDailyStatsRepository.countAttendanceByUser(eq(10L), eq(DailyStatus.FINISHED), any(), any()))
                .thenReturn(List.of(new Object[]{1L, 1L}, new Object[]{2L, 1L}, new Object[]{3L, 1L}));

        PeladaAttendanceDTO result = attendanceService.getAttendanceRanking(10L, null, "ana@example.com");

        assertThat(result.rows()).extracting(PeladaAttendanceDTO.Row::username)
                .containsExactly("ana", "Bruno", "carla");
    }

    @Test
    void getAttendanceRanking_noFinishedSessions_everyRateIsZero() {
        stubCaller(bruno);
        when(dailyRepository.countByPeladaAndStatusInRange(eq(10L), eq(DailyStatus.FINISHED), any(), any()))
                .thenReturn(0L);
        when(userDailyStatsRepository.countAttendanceByUser(eq(10L), eq(DailyStatus.FINISHED), any(), any()))
                .thenReturn(List.of());

        PeladaAttendanceDTO result = attendanceService.getAttendanceRanking(10L, null, "bruno@example.com");

        assertThat(result.totalSessions()).isZero();
        assertThat(result.rows()).hasSize(3).allSatisfy(row -> {
            assertThat(row.rate()).isZero();
            assertThat(row.sessionsAttended()).isZero();
        });
    }

    @Test
    void getAttendanceRanking_ignoresPlayersWhoAreNoLongerMembers() {
        stubCaller(ana);
        when(dailyRepository.countByPeladaAndStatusInRange(eq(10L), eq(DailyStatus.FINISHED), any(), any()))
                .thenReturn(3L);
        when(userDailyStatsRepository.countAttendanceByUser(eq(10L), eq(DailyStatus.FINISHED), any(), any()))
                .thenReturn(List.<Object[]>of(new Object[]{4L, 3L}));

        PeladaAttendanceDTO result = attendanceService.getAttendanceRanking(10L, null, "ana@example.com");

        assertThat(result.rows()).extracting(PeladaAttendanceDTO.Row::userId)
                .containsExactlyInAnyOrder(1L, 2L, 3L);
    }

    @Test
    void getAttendanceRanking_flagsEachMembersCurrentType() {
        stubCaller(ana);
        when(dailyRepository.countByPeladaAndStatusInRange(eq(10L), eq(DailyStatus.FINISHED), any(), any()))
                .thenReturn(1L);
        when(userDailyStatsRepository.countAttendanceByUser(eq(10L), eq(DailyStatus.FINISHED), any(), any()))
                .thenReturn(List.of());
        when(mensalistaRepository.findUserIdsByPelada(pelada)).thenReturn(Set.of(1L));

        PeladaAttendanceDTO result = attendanceService.getAttendanceRanking(10L, null, "ana@example.com");

        assertThat(result.rows())
                .extracting(PeladaAttendanceDTO.Row::userId, PeladaAttendanceDTO.Row::isMensalista)
                .containsExactlyInAnyOrder(tuple(1L, true), tuple(2L, false), tuple(3L, false));
    }

    @Test
    void getAttendanceRanking_notMember_throwsForbidden() {
        stubCaller(outsider);

        assertThatThrownBy(() -> attendanceService.getAttendanceRanking(10L, null, "out@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
        verifyNoInteractions(dailyRepository, userDailyStatsRepository, mensalistaRepository);
    }

    @Test
    void getAttendanceRanking_unknownPelada_throwsNotFound() {
        when(userAuthHelper.getAuthenticatedUser("ana@example.com")).thenReturn(ana);
        when(peladaRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> attendanceService.getAttendanceRanking(99L, null, "ana@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }
}
