package com.futspring.backend.domain.daily.results;

import com.futspring.backend.domain.subscription.SubscriptionGuard;
import org.springframework.context.ApplicationEventPublisher;
import com.futspring.backend.domain.daily.dto.DailyDetailDTO.MatchDTO;
import com.futspring.backend.domain.daily.dto.MatchResultDTO;
import com.futspring.backend.domain.daily.dto.PopulateDailyRequestDTO;
import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.daily.results.LeagueTableEntry;
import com.futspring.backend.domain.daily.results.Match;
import com.futspring.backend.domain.daily.results.PlayerMatchStat;
import com.futspring.backend.domain.daily.team.Team;
import com.futspring.backend.domain.daily.attendance.DailyAttendanceRepository;
import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.daily.results.LeagueTableEntryRepository;
import com.futspring.backend.domain.daily.results.MatchRepository;
import com.futspring.backend.domain.daily.results.PlayerMatchStatRepository;
import com.futspring.backend.domain.daily.team.TeamRepository;
import com.futspring.backend.domain.daily.DailyDTOMapper;
import com.futspring.backend.domain.daily.DailyListItemAssembler;
import com.futspring.backend.domain.daily.DailyTeamManagementService;
import com.futspring.backend.domain.file.FileUploadService;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.member.PeladaMensalistaRepository;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import com.futspring.backend.domain.stats.AggregateRebuildService;
import com.futspring.backend.domain.stats.model.DailyAward;
import com.futspring.backend.domain.stats.model.UserDailyStats;
import com.futspring.backend.domain.stats.model.DailyAwardRepository;
import com.futspring.backend.domain.stats.model.RankingRepository;
import com.futspring.backend.domain.stats.model.StatsRepository;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.support.InMemoryAttendance;
import com.futspring.backend.support.MembershipStubs;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DailyResultsServiceTest {

    @Mock
    ApplicationEventPublisher eventPublisher;

    @Mock PeladaRepository peladaRepository;
    @Mock DailyTeamManagementService dailyTeamManagementService;
    @Mock FileUploadService fileUploadService;
    @Mock UserAuthenticationHelper userAuthHelper;
    @Mock DailyRepository dailyRepository;
    @Mock DailyAttendanceRepository attendanceRepository;
    @Mock PeladaMensalistaRepository mensalistaRepository;
    @Mock UserRepository userRepository;
    @Mock TeamRepository teamRepository;
    @Mock MatchRepository matchRepository;
    @Mock PlayerMatchStatRepository playerMatchStatRepository;
    @Mock UserDailyStatsRepository userDailyStatsRepository;
    @Mock LeagueTableEntryRepository leagueTableEntryRepository;
    @Mock DailyAwardRepository dailyAwardRepository;
    @Mock StatsRepository statsRepository;
    @Mock RankingRepository rankingRepository;

    DailyResultsService resultsService;
    DailyFinalizeService finalizeService;
    DailyImportService importService;
    InMemoryAttendance attendance;

    User admin;
    User member;
    Pelada pelada;
    Daily inCourseDaily;
    Team team1;
    Team team2;

    @BeforeEach
    void setUp() {
        PeladaAccessHelper accessHelper = new PeladaAccessHelper(peladaRepository);
        DailyLeagueTable leagueTable = new DailyLeagueTable(leagueTableEntryRepository);
        SubscriptionGuard subscriptionGuard = org.mockito.Mockito.mock(SubscriptionGuard.class);
        finalizeService = new DailyFinalizeService(
                fileUploadService, userAuthHelper, accessHelper,
                new AggregateRebuildService(userDailyStatsRepository, dailyAwardRepository, rankingRepository, statsRepository),
                leagueTable, dailyRepository, teamRepository, matchRepository, playerMatchStatRepository,
                userDailyStatsRepository, dailyAwardRepository,
                new DailyListItemAssembler(attendanceRepository, teamRepository, matchRepository, mensalistaRepository, userDailyStatsRepository),
                eventPublisher, subscriptionGuard);
        resultsService = new DailyResultsService(
                userAuthHelper, accessHelper, finalizeService, leagueTable, new DailyDTOMapper(), dailyRepository,
                teamRepository, matchRepository, playerMatchStatRepository, userDailyStatsRepository,
                dailyAwardRepository, subscriptionGuard);
        importService = new DailyImportService(
                userAuthHelper, accessHelper, dailyTeamManagementService, dailyRepository, attendanceRepository,
                userRepository, teamRepository, matchRepository, playerMatchStatRepository, subscriptionGuard);

        admin = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(1L).email("admin@example.com").username("admin").password("hash").build();
        member = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(2L).email("member@example.com").username("member").password("hash").build();

        pelada = Pelada.builder()
                .id(10L)
                .name("Pelada")
                .dayOfWeek("FRIDAY")
                .timeOfDay("18:00")
                .duration(2f)
                .numberOfTeams(2)
                .playersPerTeam(1)
                .members(new HashSet<>(Set.of(admin, member)))
                .admins(new HashSet<>(Set.of(admin)))
                .creator(admin)
                .build();

        team1 = Team.builder().id(1L).name("Red").color("#FF0000").players(new HashSet<>(Set.of(admin))).build();
        team2 = Team.builder().id(2L).name("Blue").color("#0000FF").players(new HashSet<>(Set.of(member))).build();

        inCourseDaily = Daily.builder()
                .id(100L)
                .pelada(pelada)
                .dailyDate(LocalDate.now())
                .dailyTime("18:00")
                .status(DailyStatus.IN_COURSE)
                .build();
        MembershipStubs.stubMembership(peladaRepository, pelada);
        attendance = InMemoryAttendance.stub(attendanceRepository);
        attendance.confirm(inCourseDaily, admin, member);
    }

    // --- submitResults ---

    @Test
    void submitResults_success_returnsMatchDTOs() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));

        Match savedMatch = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2)
                .team1Score(2).team2Score(1).winner(team1).build();
        when(matchRepository.save(any(Match.class))).thenReturn(savedMatch);
        when(playerMatchStatRepository.saveAll(any())).thenReturn(List.of());

        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(savedMatch));
        when(leagueTableEntryRepository.findByDailyOrderByPositionAsc(inCourseDaily)).thenReturn(List.of());
        when(leagueTableEntryRepository.saveAll(any())).thenReturn(List.of());

        MatchResultDTO result = new MatchResultDTO(null, 1L, 2L, 2, 1, null);

        List<MatchDTO> response = resultsService.submitResults(100L, List.of(result), "admin@example.com");

        assertThat(response).hasSize(1);
        assertThat(response.get(0).team1Score()).isEqualTo(2);
        assertThat(response.get(0).team2Score()).isEqualTo(1);
    }

    @Test
    void submitResults_matchIdFromAnotherDaily_throwsNotFoundAndChangesNothing() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));
        // match 999 exists, but in another pelada's daily: it is not among this session's matches
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of());

        MatchResultDTO result = new MatchResultDTO(999L, 1L, 2L, 5, 0, null);

        assertThatThrownBy(() -> resultsService.submitResults(100L, List.of(result), "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));

        verify(matchRepository, never()).findById(any());
        verify(matchRepository, never()).save(any());
        verify(playerMatchStatRepository, never()).deleteByMatchIn(any());
        verify(playerMatchStatRepository, never()).saveAll(any());
    }

    @Test
    void submitResults_statsForPlayerOutsideTheMatch_throwsBadRequest() {
        User stranger = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(9L).email("x@example.com").username("x").password("hash").build();
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));

        MatchResultDTO result = new MatchResultDTO(null, 1L, 2L, 1, 0, List.of(new MatchResultDTO.PlayerStatInputDTO(stranger.getId(), 1, 0)));

        assertThatThrownBy(() -> resultsService.submitResults(100L, List.of(result), "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
        verify(matchRepository, never()).save(any());
    }

    @Test
    void submitResults_sameTeamTwice_throwsBadRequest() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));

        MatchResultDTO result = new MatchResultDTO(null, 1L, 1L, 0, 0, null);

        assertThatThrownBy(() -> resultsService.submitResults(100L, List.of(result), "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    @SuppressWarnings("unchecked")
    void submitResults_savesStatsOnlyForPlayersOfTheTwoTeams() {
        User benched = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(3L).email("bench@example.com").username("bench").password("hash").build();
        Team team3 = Team.builder().id(3L).name("Green").color("#00FF00").players(new HashSet<>(Set.of(benched))).build();
        attendance.confirm(inCourseDaily, benched);

        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2, team3));
        Match savedMatch = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2)
                .team1Score(1).team2Score(0).winner(team1).build();
        when(matchRepository.save(any(Match.class))).thenReturn(savedMatch);
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2, team3));
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(savedMatch));
        when(leagueTableEntryRepository.findByDailyOrderByPositionAsc(inCourseDaily)).thenReturn(List.of());

        MatchResultDTO result = new MatchResultDTO(null, 1L, 2L, 1, 0,
                List.of(new MatchResultDTO.PlayerStatInputDTO(1L, 1, 0)));

        resultsService.submitResults(100L, List.of(result), "admin@example.com");

        ArgumentCaptor<List<PlayerMatchStat>> captor = ArgumentCaptor.forClass(List.class);
        verify(playerMatchStatRepository).saveAll(captor.capture());
        assertThat(captor.getValue())
                .extracting(stat -> stat.getUser().getId())
                .containsExactlyInAnyOrder(1L, 2L);
        assertThat(captor.getValue())
                .filteredOn(stat -> stat.getUser().getId().equals(1L))
                .extracting(PlayerMatchStat::getGoals)
                .containsExactly(1);
    }

    @Test
    void submitResults_callerNotAdmin_throwsForbidden() {
        when(userAuthHelper.getAuthenticatedUser("member@example.com")).thenReturn(member);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));

        assertThatThrownBy(() -> resultsService.submitResults(100L, List.of(), "member@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void submitResults_callerNotFound_throwsNotFound() {
        when(userAuthHelper.getAuthenticatedUser("ghost@example.com"))
                .thenThrow(new AppException(HttpStatus.NOT_FOUND, "User not found"));

        assertThatThrownBy(() -> resultsService.submitResults(100L, List.of(), "ghost@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void submitResults_dailyNotFound_throwsNotFound() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> resultsService.submitResults(999L, List.of(), "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void submitResults_invalidStatus_throwsBadRequest() {
        inCourseDaily.setStatus(DailyStatus.SCHEDULED);
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));

        assertThatThrownBy(() -> resultsService.submitResults(100L, List.of(), "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void submitResults_invalidTeamIds_throwsBadRequest() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));

        MatchResultDTO result = new MatchResultDTO(null, 99L, 2L, 1, 0, null); // unknown team

        assertThatThrownBy(() -> resultsService.submitResults(100L, List.of(result), "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    // --- finalizeDaily ---

    @Test
    void finalizeDaily_callerNotAdmin_throwsForbidden() {
        when(userAuthHelper.getAuthenticatedUser("member@example.com")).thenReturn(member);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));

        assertThatThrownBy(() -> finalizeService.finalizeDaily(100L, null, null, "member@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void finalizeDaily_callerNotFound_throwsNotFound() {
        when(userAuthHelper.getAuthenticatedUser("ghost@example.com"))
                .thenThrow(new AppException(HttpStatus.NOT_FOUND, "User not found"));

        assertThatThrownBy(() -> finalizeService.finalizeDaily(100L, null, null, "ghost@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void finalizeDaily_dailyNotFound_throwsNotFound() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> finalizeService.finalizeDaily(999L, null, null, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void finalizeDaily_invalidStatus_throwsBadRequest() {
        inCourseDaily.setStatus(DailyStatus.SCHEDULED);
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));

        assertThatThrownBy(() -> finalizeService.finalizeDaily(100L, null, null, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void finalizeDaily_noMatches_throwsBadRequest() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(Collections.emptyList());

        assertThatThrownBy(() -> finalizeService.finalizeDaily(100L, null, null, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void finalizeDaily_invalidPuskasWinner_throwsBadRequest() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        Match match = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2)
                .team1Score(1).team2Score(0).winner(team1).build();
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(match));

        // puskas winner id 99 is not on any of the session's teams
        assertThatThrownBy(() -> finalizeService.finalizeDaily(100L, List.of(99L), null, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void finalizeDaily_success_marksFinishedAndSavesStats() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));

        Match match = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2)
                .team1Score(2).team2Score(0).winner(team1).build();
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(match));
        when(userDailyStatsRepository.findByDaily(inCourseDaily)).thenReturn(Collections.emptyList());
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));
        when(playerMatchStatRepository.findByMatchInWithUser(any())).thenReturn(Collections.emptyList());
        when(leagueTableEntryRepository.findByDailyOrderByPositionAsc(inCourseDaily)).thenReturn(Collections.emptyList());
        when(leagueTableEntryRepository.saveAll(any())).thenReturn(Collections.emptyList());
        when(dailyAwardRepository.findByDaily(inCourseDaily)).thenReturn(Optional.empty());
        when(dailyAwardRepository.save(any())).thenReturn(null);
        when(rankingRepository.findByPeladaAndUserIn(eq(pelada), any())).thenReturn(Collections.emptyList());
        when(statsRepository.findByUserIn(any())).thenReturn(Collections.emptyList());
        when(userDailyStatsRepository.aggregateRankingByUsersAndPelada(any(), eq(pelada))).thenReturn(Collections.emptyList());
        when(userDailyStatsRepository.aggregateStatsByUsers(any())).thenReturn(Collections.emptyList());
        when(dailyAwardRepository.findPuskasDatesByUsers(any())).thenReturn(Collections.emptyList());
        when(dailyRepository.save(any())).thenReturn(inCourseDaily);
        when(userDailyStatsRepository.saveAll(any())).thenReturn(Collections.emptyList());

        finalizeService.finalizeDaily(100L, null, null, "admin@example.com");

        assertThat(inCourseDaily.getStatus()).isEqualTo(DailyStatus.FINISHED);
        assertThat(inCourseDaily.isFinished()).isTrue();
        verify(dailyRepository).save(inCourseDaily);
        verify(rankingRepository).saveAll(any());
        verify(statsRepository).saveAll(any());
    }

    @Test
    void finalizeDaily_usesTeamPlayersNotTheConfirmedList() {
        // member is on team2 but un-confirmed after the sort; bench confirmed after the sort and is on no team
        User bench = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(3L).email("bench@example.com").username("bench").password("hash").build();
        attendance.confirm(inCourseDaily, admin, bench);
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));

        Match match = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2)
                .team1Score(0).team2Score(1).winner(team2).build();
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(match));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));
        when(playerMatchStatRepository.findByMatchInWithUser(any())).thenReturn(List.of(
                PlayerMatchStat.builder().match(match).user(admin).goals(0).assists(0).build(),
                PlayerMatchStat.builder().match(match).user(member).goals(1).assists(0).build()));
        when(dailyAwardRepository.findByDaily(inCourseDaily)).thenReturn(Optional.empty());
        stubCloseSession(Collections.emptyList());

        finalizeService.finalizeDaily(100L, List.of(2L), null, "admin@example.com");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Collection<UserDailyStats>> statsCaptor = ArgumentCaptor.forClass(Collection.class);
        verify(userDailyStatsRepository).saveAll(statsCaptor.capture());
        Map<Long, UserDailyStats> byUser = new HashMap<>();
        statsCaptor.getValue().forEach(uds -> byUser.put(uds.getUser().getId(), uds));
        assertThat(byUser).containsOnlyKeys(1L, 2L);
        assertThat(byUser.get(2L).getGoals()).isEqualTo(1);
        assertThat(byUser.get(2L).getMatchesPlayed()).isEqualTo(1);
        assertThat(byUser.get(2L).isWonSession()).isTrue();

        ArgumentCaptor<DailyAward> awardCaptor = ArgumentCaptor.forClass(DailyAward.class);
        verify(dailyAwardRepository).save(awardCaptor.capture());
        assertThat(awardCaptor.getValue().getArtilheiroWinners()).containsExactly(member);
        assertThat(awardCaptor.getValue().getPuskasWinners()).containsExactly(member);

        ArgumentCaptor<DailyFinalizedEvent> eventCaptor = ArgumentCaptor.forClass(DailyFinalizedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        DailyFinalizedEvent event = eventCaptor.getValue();
        assertThat(event.firstFinalize()).isTrue();
        assertThat(event.actor()).isEqualTo(admin);
        // the session's players are the players on the teams, not the confirmed list
        assertThat(event.players()).containsExactlyInAnyOrder(admin, member);
        assertThat(event.puskasWinners()).containsExactly(member);
        assertThat(event.artilheiroWinners()).containsExactly(member);
    }

    @Test
    void finalizeDaily_alreadyFinished_isNotTheFirstFinalize() {
        inCourseDaily.setStatus(DailyStatus.FINISHED);
        inCourseDaily.setFinished(true);
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        Match match = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2)
                .team1Score(1).team2Score(0).winner(team1).build();
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(match));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));
        when(playerMatchStatRepository.findByMatchInWithUser(any())).thenReturn(Collections.emptyList());
        when(dailyAwardRepository.findByDaily(inCourseDaily)).thenReturn(Optional.empty());
        stubCloseSession(Collections.emptyList());

        finalizeService.finalizeDaily(100L, List.of(2L), null, "admin@example.com");

        verify(eventPublisher).publishEvent(argThat((Object e) -> e instanceof DailyFinalizedEvent f && !f.firstFinalize()));
    }

    @Test
    void finalizeDaily_puskasWinnerNotOnATeam_throwsBadRequest() {
        User bench = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(3L).email("bench@example.com").username("bench").password("hash").build();
        attendance.confirm(inCourseDaily, bench);
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        Match match = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2)
                .team1Score(1).team2Score(0).winner(team1).build();
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(match));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));

        assertThatThrownBy(() -> finalizeService.finalizeDaily(100L, List.of(3L), null, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
        verify(userDailyStatsRepository, never()).saveAll(any());
    }

    @Test
    void finalizeDaily_again_rebuildsPlayersOfThePreviousFinalize() {
        User former = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(4L).email("former@example.com").username("former").password("hash").build();
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        Match match = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2)
                .team1Score(1).team2Score(0).winner(team1).build();
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(match));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));
        when(playerMatchStatRepository.findByMatchInWithUser(any())).thenReturn(Collections.emptyList());
        when(dailyAwardRepository.findByDaily(inCourseDaily)).thenReturn(Optional.empty());
        stubCloseSession(List.of(UserDailyStats.builder().daily(inCourseDaily).user(former).build()));

        finalizeService.finalizeDaily(100L, null, null, "admin@example.com");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Collection<User>> playersCaptor = ArgumentCaptor.forClass(Collection.class);
        verify(statsRepository).findByUserIn(playersCaptor.capture());
        assertThat(playersCaptor.getValue()).containsExactlyInAnyOrder(admin, member, former);
    }

    // Stubs the rest of the close-session pipeline (stats, league table, award save, Ranking/Stats rebuild)
    private void stubCloseSession(List<UserDailyStats> previousStats) {
        when(userDailyStatsRepository.findByDaily(inCourseDaily)).thenReturn(previousStats);
        when(leagueTableEntryRepository.findByDailyOrderByPositionAsc(inCourseDaily)).thenReturn(Collections.emptyList());
        when(leagueTableEntryRepository.saveAll(any())).thenReturn(Collections.emptyList());
        when(dailyAwardRepository.save(any())).thenReturn(null);
        when(rankingRepository.findByPeladaAndUserIn(eq(pelada), any())).thenReturn(Collections.emptyList());
        when(statsRepository.findByUserIn(any())).thenReturn(Collections.emptyList());
        when(userDailyStatsRepository.aggregateRankingByUsersAndPelada(any(), eq(pelada))).thenReturn(Collections.emptyList());
        when(userDailyStatsRepository.aggregateStatsByUsers(any())).thenReturn(Collections.emptyList());
        when(dailyAwardRepository.findPuskasDatesByUsers(any())).thenReturn(Collections.emptyList());
        when(dailyRepository.save(any())).thenReturn(inCourseDaily);
        when(userDailyStatsRepository.saveAll(any())).thenReturn(Collections.emptyList());
    }

    // --- submitResults: replace semantics and finished sessions ---

    @Test
    void submitResults_savedMatchLeftOut_isDeleted() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));

        Match kept = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2).team1Score(0).team2Score(0).build();
        Match removed = Match.builder().id(51L).daily(inCourseDaily).team1(team1).team2(team2).team1Score(3).team2Score(0).build();
        when(matchRepository.save(kept)).thenReturn(kept);
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(kept, removed));
        when(leagueTableEntryRepository.findByDailyOrderByPositionAsc(inCourseDaily)).thenReturn(List.of());

        MatchResultDTO result = new MatchResultDTO(50L, 1L, 2L, 1, 0, null);

        resultsService.submitResults(100L, List.of(result), "admin@example.com");

        // one DELETE for the stats of every saved match: the edited one and the removed one
        verify(playerMatchStatRepository).deleteByMatchIn(argThat(matches -> Set.copyOf(matches).equals(Set.of(kept, removed))));
        verify(matchRepository).deleteAll(List.of(removed));
        // the league table only counts the kept match
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<LeagueTableEntry>> tableCaptor = ArgumentCaptor.forClass(List.class);
        verify(leagueTableEntryRepository).saveAll(tableCaptor.capture());
        assertThat(tableCaptor.getValue().get(0).getTeam()).isEqualTo(team1);
        assertThat(tableCaptor.getValue().get(0).getGoalsFor()).isEqualTo(1);
    }

    @Test
    void submitResults_sameMatchIdTwice_throwsBadRequest() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));
        Match existing = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2).build();
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(existing));

        MatchResultDTO result = new MatchResultDTO(50L, 1L, 2L, 1, 0, null);

        assertThatThrownBy(() -> resultsService.submitResults(100L, List.of(result, result), "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void submitResults_onFinishedDaily_recomputesStatsAndKeepsVotedAwards() {
        inCourseDaily.setStatus(DailyStatus.FINISHED);
        inCourseDaily.setFinished(true);
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(inCourseDaily));
        when(teamRepository.findByDailyWithPlayers(inCourseDaily)).thenReturn(List.of(team1, team2));

        Match match = Match.builder().id(50L).daily(inCourseDaily).team1(team1).team2(team2).team1Score(1).team2Score(0).build();
        when(matchRepository.save(match)).thenReturn(match);
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of(match));
        when(playerMatchStatRepository.findByMatchInWithUser(any())).thenReturn(List.of(
                PlayerMatchStat.builder().match(match).user(member).goals(0).assists(0).build(),
                PlayerMatchStat.builder().match(match).user(admin).goals(0).assists(0).build()));
        DailyAward award = DailyAward.builder().daily(inCourseDaily).build();
        award.getPuskasWinners().add(member);
        when(dailyAwardRepository.findByDaily(inCourseDaily)).thenReturn(Optional.of(award));
        stubCloseSession(Collections.emptyList());

        MatchResultDTO.PlayerStatInputDTO goals = new MatchResultDTO.PlayerStatInputDTO(2L, 2, 0);
        MatchResultDTO result = new MatchResultDTO(50L, 1L, 2L, 0, 2, List.of(goals));

        resultsService.submitResults(100L, List.of(result), "admin@example.com");

        verify(userDailyStatsRepository).saveAll(any());
        verify(rankingRepository).saveAll(any());
        verify(statsRepository).saveAll(any());
        assertThat(award.getPuskasWinners()).containsExactly(member);
        assertThat(inCourseDaily.getStatus()).isEqualTo(DailyStatus.FINISHED);
        // editing the results doesn't announce the session or its awards again
        verifyNoInteractions(eventPublisher);
    }

    // --- populateFromMessage ---

    @Test
    void populateFromMessage_matchBetweenTheSameTeam_throwsBadRequest() {
        inCourseDaily.setStatus(DailyStatus.CONFIRMED);
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(dailyRepository.findById(100L)).thenReturn(Optional.of(inCourseDaily));
        when(userRepository.findAllById(any())).thenReturn(List.of(admin, member));
        when(matchRepository.findByDaily(inCourseDaily)).thenReturn(List.of());
        long[] nextId = {1};
        when(teamRepository.save(any(Team.class))).thenAnswer(inv -> {
            Team t = inv.getArgument(0);
            t.setId(nextId[0]++);
            return t;
        });

        PopulateDailyRequestDTO.ParsedMatchDTO match = new PopulateDailyRequestDTO.ParsedMatchDTO("Azul", 2, "azul", 1);
        PopulateDailyRequestDTO request = new PopulateDailyRequestDTO(
                List.of(parsedTeam("Azul", admin), parsedTeam("Vermelho", member)), List.of(match));

        assertThatThrownBy(() -> importService.populateFromMessage(100L, request, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
        verify(matchRepository, never()).save(any());
    }

    private static PopulateDailyRequestDTO.ParsedTeamDTO parsedTeam(String color, User player) {
        PopulateDailyRequestDTO.ParsedPlayerDTO parsedPlayer = new PopulateDailyRequestDTO.ParsedPlayerDTO(player.getId(), 0, 0);
        PopulateDailyRequestDTO.ParsedTeamDTO team = new PopulateDailyRequestDTO.ParsedTeamDTO(color, "#0000FF", List.of(parsedPlayer));
        return team;
    }
}
