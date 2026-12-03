package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.stats.dto.HomeSessionsDTO;
import com.futspring.backend.domain.user.dto.PlayerIdentityDTO;
import org.springframework.data.domain.PageRequest;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import com.futspring.backend.domain.stats.dto.StatsDTO;
import com.futspring.backend.domain.stats.dto.UserMatchHistoryDTO;
import com.futspring.backend.domain.stats.dto.UserStatsTimelineDTO;
import com.futspring.backend.domain.stats.model.UserDailyStats;
import com.futspring.backend.domain.stats.model.DailyAwardRepository;
import com.futspring.backend.domain.stats.model.StatsRepository;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Profile statistics. The owner sees everything; another user can see the profile only if they share a
 * pelada, and then the timeline and history only include sessions of the peladas they share.
 */
@Service
@RequiredArgsConstructor
public class StatsService {

    private final UserRepository userRepository;
    private final PeladaRepository peladaRepository;
    private final StatsRepository statsRepository;
    private final UserDailyStatsRepository userDailyStatsRepository;
    private final DailyAwardRepository dailyAwardRepository;
    private final UserAuthenticationHelper userAuthHelper;

    @Transactional(readOnly = true)
    public StatsDTO getStats(Long userId, String callerEmail) {
        User user = findUser(userId);
        requireCanView(user, userAuthHelper.getAuthenticatedUser(callerEmail));

        Map<String, Integer> awards = dailyAwardRepository.countAwardsByUser(userId).stream()
                .collect(Collectors.toMap(row -> (String) row[0], row -> ((Number) row[1]).intValue()));
        int wiltballWins = awards.getOrDefault("BOLA_MURCHA", 0);
        int artilheiroWins = awards.getOrDefault("ARTILHEIRO", 0);
        int garcomWins = awards.getOrDefault("GARCOM", 0);
        return statsRepository.findByUser(user)
                .map(stats -> StatsDTO.fromStats(stats, wiltballWins, artilheiroWins, garcomWins))
                .orElseGet(() -> StatsDTO.fromUser(user, wiltballWins, artilheiroWins, garcomWins));
    }

    @Transactional(readOnly = true)
    public UserStatsTimelineDTO getTimeline(Long userId, LocalDate from, LocalDate to, String callerEmail) {
        if (from.isAfter(to)) {
            throw new AppException(HttpStatus.BAD_REQUEST, "A data inicial deve ser anterior à data final");
        }
        User user = findUser(userId);
        User caller = userAuthHelper.getAuthenticatedUser(callerEmail);
        requireCanView(user, caller);

        List<UserDailyStats> statsList = isSelf(user, caller)
                ? userDailyStatsRepository.findByUserAndDateRange(user, from, to)
                : userDailyStatsRepository.findByUserAndDateRangeInPeladas(user, from, to,
                        peladaRepository.findIdsByMemberId(caller.getId()));

        List<UserStatsTimelineDTO.TimelinePoint> points = statsList.stream()
                .map(uds -> UserStatsTimelineDTO.TimelinePoint.builder()
                        .date(uds.getDaily().getDailyDate())
                        .goals(uds.getGoals())
                        .assists(uds.getAssists())
                        .wins(uds.getWins())
                        .matchesPlayed(uds.getMatchesPlayed())
                        .build())
                .toList();

        return UserStatsTimelineDTO.builder().points(points).build();
    }

    @Transactional(readOnly = true)
    public UserMatchHistoryDTO getMatchHistory(Long userId, String callerEmail) {
        User user = findUser(userId);
        User caller = userAuthHelper.getAuthenticatedUser(callerEmail);
        requireCanView(user, caller);

        List<UserDailyStats> statsList = isSelf(user, caller)
                ? userDailyStatsRepository.findHistoryByUser(user)
                : userDailyStatsRepository.findHistoryByUserInPeladas(user,
                        peladaRepository.findIdsByMemberId(caller.getId()));

        List<UserMatchHistoryDTO.MatchRow> rows = statsList.stream()
                .map(uds -> UserMatchHistoryDTO.MatchRow.builder()
                        .dailyId(uds.getDaily().getId())
                        .date(uds.getDaily().getDailyDate())
                        .peladaId(uds.getDaily().getPelada().getId())
                        .peladaName(uds.getDaily().getPelada().getName())
                        .goals(uds.getGoals())
                        .assists(uds.getAssists())
                        .matchesPlayed(uds.getMatchesPlayed())
                        .wins(uds.getWins())
                        .result(uds.getMatchesPlayed() == 0 ? "—" : uds.isWonSession() ? "W" : "L")
                        .build())
                .toList();

        return UserMatchHistoryDTO.builder().rows(rows).build();
    }

    @Transactional(readOnly = true)
    public HomeSessionsDTO getHomeSessions(String callerEmail) {
        User caller = userAuthHelper.getAuthenticatedUser(callerEmail);
        var recent = userDailyStatsRepository.findRecentByUser(caller, DailyStatus.FINISHED, PageRequest.of(0, 8))
                .reversed().stream().map(HomeSessionsDTO.SessionPoint::from).toList();
        var last = userDailyStatsRepository.findRecentByMember(caller, DailyStatus.FINISHED, PageRequest.of(0, 1))
                .stream().findFirst().map(this::toHomeSession).orElse(null);
        return new HomeSessionsDTO(recent, last);
    }

    private HomeSessionsDTO.LastSession toHomeSession(UserDailyStats stats) {
        var daily = stats.getDaily();
        var awards = dailyAwardRepository.findByDaily(daily)
                .map(a -> new HomeSessionsDTO.Awards(
                        playerIdentities(a.getArtilheiroWinners()), playerIdentities(a.getGarcomWinners()),
                        playerIdentities(a.getPuskasWinners()), playerIdentities(a.getWiltballWinners())))
                .orElseGet(() -> new HomeSessionsDTO.Awards(List.of(), List.of(), List.of(), List.of()));
        return new HomeSessionsDTO.LastSession(daily.getId(), daily.getDailyDate(), daily.getPelada().getName(),
                daily.getChampionImage(), stats.isWonSession(), stats.getWins(), stats.getMatchesPlayed(),
                stats.getGoals(), stats.getAssists(), awards);
    }

    private static List<PlayerIdentityDTO> playerIdentities(List<User> winners) {
        return winners.stream().sorted(java.util.Comparator.comparing(User::getId))
                .map(PlayerIdentityDTO::from).toList();
    }

    private void requireCanView(User user, User caller) {
        if (!isSelf(user, caller) && !peladaRepository.existsSharedPelada(caller.getId(), user.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, "Você só pode ver estatísticas de jogadores das suas peladas");
        }
    }

    private static boolean isSelf(User user, User caller) {
        return user.getId().equals(caller.getId());
    }

    private User findUser(Long id) {
        return userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Usuário não encontrado"));
    }
}
