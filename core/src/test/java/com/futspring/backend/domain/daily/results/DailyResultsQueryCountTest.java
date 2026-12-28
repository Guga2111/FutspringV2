package com.futspring.backend.domain.daily.results;

import com.futspring.backend.domain.daily.dto.DailyDetailDTO.MatchDTO;
import com.futspring.backend.domain.daily.dto.MatchResultDTO;
import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.DailyService;
import com.futspring.backend.domain.daily.dto.DailyDetailDTO.AutomaticAwardDTO;
import com.futspring.backend.domain.pelada.award.AwardType;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.daily.team.Team;
import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.daily.team.TeamRepository;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import com.futspring.backend.support.BaseIntegrationTest;
import com.futspring.backend.support.QueryCounter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

// Submitting results reads a constant number of queries whatever the number of matches (N+1 guard)
class DailyResultsQueryCountTest extends BaseIntegrationTest {

    @Autowired DailyResultsService resultsService;
    @Autowired DailyService dailyService;
    @Autowired UserDailyStatsRepository statsRepository;
    @Autowired DailyFinalizeService finalizeService;
    @Autowired DailyRepository dailyRepository;
    @Autowired TeamRepository teamRepository;
    @Autowired PeladaRepository peladaRepository;
    @Autowired UserRepository userRepository;
    @Autowired QueryCounter queryCounter;

    User admin;
    Pelada pelada;

    @BeforeEach
    void setUp() {
        admin = user();
        pelada = peladaRepository.save(Pelada.builder().name("Contagem").dayOfWeek("FRIDAY").timeOfDay("18:00").duration(2f)
                .creator(admin).members(new HashSet<>(Set.of(admin))).admins(new HashSet<>(Set.of(admin)))
                .numberOfTeams(2).playersPerTeam(2).build());
    }

    User user() {
        String name = "p" + UUID.randomUUID();
        return userRepository.save(User.builder().emailVerifiedAt(java.time.Instant.EPOCH).email(name + "@count.test").username(name).password("hash").build());
    }

    record Session(Daily daily, Team team1, Team team2) {}

    Session session() {
        Daily daily = dailyRepository.save(Daily.builder().pelada(pelada).dailyDate(LocalDate.now()).dailyTime("18:00")
                .status(DailyStatus.IN_COURSE).build());
        List<Team> teams = new ArrayList<>();
        for (int t = 0; t < 2; t++) {
            Set<User> players = new HashSet<>(Set.of(user(), user()));
            pelada.getMembers().addAll(players);
            teams.add(teamRepository.save(Team.builder().daily(daily).name("Time " + (t + 1)).players(players).build()));
        }
        return new Session(daily, teams.get(0), teams.get(1));
    }

    // `matchIds` null creates new matches; otherwise edits those matches with a new score
    List<MatchResultDTO> results(Session s, int count, List<Long> matchIds, int team1Score) {
        Long scorer = s.team1().getPlayers().iterator().next().getId();
        return IntStream.range(0, count).mapToObj(i -> new MatchResultDTO(matchIds == null ? null : matchIds.get(i),
                s.team1().getId(), s.team2().getId(), team1Score, 0,
                List.of(new MatchResultDTO.PlayerStatInputDTO(scorer, team1Score, 0)))).toList();
    }

    List<Long> submit(Session s, List<MatchResultDTO> results) {
        return resultsService.submitResults(s.daily().getId(), results, admin.getEmail()).stream().map(MatchDTO::id).toList();
    }

    // Reads of creating `count` matches and then of editing them, live or after finalizing
    List<Long> reads(int count, boolean finished) {
        Session s = session();
        if (finished) {
            List<Long> ids = submit(s, results(s, count, null, 1));
            finalizeService.finalizeDaily(s.daily().getId(), null, null, admin.getEmail());
            long edit = queryCounter.reads(() -> submit(s, results(s, count, ids, 2)));
            return List.of(edit);
        }
        List<Long> ids = new ArrayList<>();
        long create = queryCounter.reads(() -> ids.addAll(submit(s, results(s, count, null, 1))));
        long edit = queryCounter.reads(() -> submit(s, results(s, count, ids, 2)));
        return List.of(create, edit);
    }

    @Test
    void highlightsKeepTiesAndReprocessingKeepsSingleRowsAndRecordedChoices() {
        pelada.setAwardMask(AwardType.maskOf(List.of(AwardType.values())));
        Session s = session();
        Long dailyId = s.daily().getId();
        Long left = s.team1().getPlayers().iterator().next().getId();
        Long right = s.team2().getPlayers().iterator().next().getId();
        assertThat(dailyService.getDailyDetail(dailyId, admin.getEmail()).automaticAwards())
                .allSatisfy(highlight -> {
                    assertThat(highlight.winnerIds()).isEmpty();
                    assertThat(highlight.score()).isZero();
                });

        var scoring = List.of(new MatchResultDTO.PlayerStatInputDTO(left, 1, 1),
                new MatchResultDTO.PlayerStatInputDTO(right, 1, 1));
        long matchId = submit(s, List.of(new MatchResultDTO(null, s.team1().getId(), s.team2().getId(), 2, 2, scoring))).getFirst();
        List<Long> tied = Stream.of(left, right).sorted().toList();
        var live = dailyService.getDailyDetail(dailyId, admin.getEmail());
        assertThat(live.automaticAwards()).containsExactly(
                new AutomaticAwardDTO(AwardType.ARTILHEIRO, 1, tied),
                new AutomaticAwardDTO(AwardType.GARCOM, 1, tied),
                new AutomaticAwardDTO(AwardType.PLAYMAKER, 2, tied));

        finalizeService.finalizeDaily(dailyId, List.of(left, left), List.of(right), admin.getEmail());
        finalizeService.finalizeDaily(dailyId, List.of(left), List.of(right), admin.getEmail());
        var finished = dailyService.getDailyDetail(dailyId, admin.getEmail());
        assertThat(finished.automaticAwards()).isEqualTo(live.automaticAwards());
        assertThat(finished.award().puskasWinnerIds()).containsExactly(left);
        assertThat(finished.award().wiltballWinnerIds()).containsExactly(right);
        assertThat(finished.award().artilheiroWinnerIds()).containsExactlyInAnyOrder(left, right);
        assertThat(finished.award().garcomWinnerIds()).containsExactlyInAnyOrder(left, right);
        assertThat(statsRepository.findByDaily(s.daily())).hasSize(4);

        submit(s, List.of(new MatchResultDTO(matchId, s.team1().getId(), s.team2().getId(), 1, 0,
                List.of(new MatchResultDTO.PlayerStatInputDTO(left, 1, 0)))));
        var edited = dailyService.getDailyDetail(dailyId, admin.getEmail());
        assertThat(edited.automaticAwards()).contains(new AutomaticAwardDTO(AwardType.PLAYMAKER, 1, List.of(left)));
        assertThat(edited.award().puskasWinnerIds()).containsExactly(left);
        assertThat(edited.award().wiltballWinnerIds()).containsExactly(right);
        assertThat(statsRepository.findByDaily(s.daily())).hasSize(4);
    }

    @Test
    void submittingResultsOnALiveSessionReadsAConstantNumberOfQueries() {
        reads(2, false); // warm-up: one-off context loads don't count
        assertThat(reads(8, false)).isEqualTo(reads(2, false));
    }

    @Test
    void editingResultsOfAFinishedSessionReadsAConstantNumberOfQueries() {
        reads(2, true);
        assertThat(reads(8, true)).isEqualTo(reads(2, true));
    }
}
