package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.PeladaSeasonCatalog;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository.SeasonTotals;
import org.springframework.transaction.annotation.Isolation;
import com.futspring.backend.domain.pelada.member.PeladaPlayerStars;
import com.futspring.backend.domain.pelada.member.PeladaPlayerStarsRepository;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import com.futspring.backend.domain.stats.dto.PlayerPeladaHistoryDTO;
import com.futspring.backend.domain.stats.dto.PlayerPeladaStatsDTO;
import com.futspring.backend.domain.stats.dto.RankingDTO;
import com.futspring.backend.domain.stats.model.Ranking;
import com.futspring.backend.domain.stats.model.DailyAwardRepository;
import com.futspring.backend.domain.stats.model.RankingRepository;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;


@Service
@RequiredArgsConstructor
public class RankingService {

    private final PeladaRepository peladaRepository;
    private final UserAuthenticationHelper userAuthHelper;
    private final PeladaAccessHelper accessHelper;
    private final RankingRepository rankingRepository;
    private final DailyAwardRepository dailyAwardRepository;
    private final UserRepository userRepository;
    private final UserDailyStatsRepository userDailyStatsRepository;
    private final PeladaPlayerStarsRepository playerStarsRepository;
    private final PeladaSeasonCatalog seasons;

    @Transactional(readOnly = true)
    public List<RankingDTO> getRanking(Long peladaId, Long seasonId, String callerEmail) {
        User caller = userAuthHelper.getAuthenticatedUser(callerEmail);
        Pelada pelada = findPelada(peladaId);
        accessHelper.requireMember(pelada, caller);

        var season = seasons.resolve(pelada, seasonId);
        List<RankingDTO> rows;
        if (season == null) {
            Map<Long, Ranking> rankingByUserId = rankingRepository.findByPeladaWithUser(pelada).stream()
                    .collect(Collectors.toMap(r -> r.getUser().getId(), r -> r));
            rows = pelada.getMembers().stream()
                    .map(member -> {
                        Ranking ranking = rankingByUserId.get(member.getId());
                        return ranking != null ? RankingDTO.fromRanking(ranking) : RankingDTO.fromUser(member);
                    })
                    .filter(row -> seasonId == null || row.matchesPlayed() > 0)
                    .toList();
        } else {
            Map<Long, SeasonTotals> totals = userDailyStatsRepository.aggregateSeason(peladaId, season.getId(), null)
                    .stream().collect(Collectors.toMap(SeasonTotals::getUserId, row -> row));
            rows = pelada.getMembers().stream()
                    .filter(member -> totals.containsKey(member.getId()))
                    .map(member -> RankingDTO.fromSeason(member, totals.get(member.getId())))
                    .toList();
        }

        return rows.stream()
                .sorted(Comparator.comparingInt(RankingDTO::goals).reversed()
                        .thenComparing(Comparator.comparingInt(RankingDTO::assists).reversed())
                        .thenComparing(RankingDTO::username, String.CASE_INSENSITIVE_ORDER))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PlayerPeladaStatsDTO getPlayerPeladaStats(Long peladaId, Long userId, Long seasonId, String callerEmail) {
        User caller = userAuthHelper.getAuthenticatedUser(callerEmail);
        Pelada pelada = findPelada(peladaId);
        accessHelper.requireMember(pelada, caller);

        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Jogador não encontrado nesta pelada"));
        if (!accessHelper.isMember(pelada, targetUser)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Jogador não encontrado nesta pelada");
        }

        var season = seasons.resolve(pelada, seasonId);
        RankingDTO ranking;
        int matchWins;
        List<Object[]> awardRows;
        if (season == null) {
            ranking = rankingRepository.findByPeladaAndUser(pelada, targetUser)
                    .map(RankingDTO::fromRanking).orElseGet(() -> RankingDTO.fromUser(targetUser));
            matchWins = userDailyStatsRepository.sumMatchWinsByUserAndPelada(targetUser, pelada);
            awardRows = dailyAwardRepository.countAwardsByUserAndPelada(userId, peladaId);
        } else {
            SeasonTotals totals = userDailyStatsRepository.aggregateSeason(peladaId, season.getId(), userId)
                    .stream().findFirst().orElse(null);
            ranking = totals == null ? RankingDTO.fromUser(targetUser) : RankingDTO.fromSeason(targetUser, totals);
            matchWins = totals == null ? 0 : Math.toIntExact(totals.getMatchWins());
            awardRows = dailyAwardRepository.countSeasonAwardsByPlayer(peladaId, season.getId(), userId);
        }
        Map<String, Integer> awards = awardRows.stream()
                .collect(Collectors.toMap(row -> (String) row[0], row -> ((Number) row[1]).intValue()));

        return PlayerPeladaStatsDTO.builder()
                .userId(userId)
                .stars(playerStarsRepository.findByPeladaAndUser(pelada, targetUser)
                        .map(PeladaPlayerStars::getStars)
                        .orElse(PeladaPlayerStars.DEFAULT_STARS))
                .goals(ranking.goals())
                .assists(ranking.assists())
                .matchesPlayed(ranking.matchesPlayed())
                .wins(ranking.wins())
                .matchWins(matchWins)
                .artilheiroWins(awards.getOrDefault("ARTILHEIRO", 0))
                .garcomWins(awards.getOrDefault("GARCOM", 0))
                .puskasWins(awards.getOrDefault("PUSKAS", 0))
                .bolaMurchaWins(awards.getOrDefault("BOLA_MURCHA", 0))
                .build();
    }

    public static final int MAX_HISTORY_LIMIT = 100;

    // limit = last N sessions (1..MAX_HISTORY_LIMIT); null = every session
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PlayerPeladaHistoryDTO getPlayerPeladaHistory(
            Long peladaId, Long userId, Integer limit, Long seasonId, String callerEmail) {
        if (limit != null && (limit < 1 || limit > MAX_HISTORY_LIMIT)) {
            throw new AppException(HttpStatus.BAD_REQUEST,
                    "O limite deve estar entre 1 e " + MAX_HISTORY_LIMIT);
        }

        User caller = userAuthHelper.getAuthenticatedUser(callerEmail);

        Pelada pelada = findPelada(peladaId);
        accessHelper.requireMember(pelada, caller);

        if (!peladaRepository.existsByIdAndMembers_Id(peladaId, userId)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Jogador não encontrado nesta pelada");
        }

        seasons.resolve(pelada, seasonId);
        Pageable pageable = limit != null ? PageRequest.of(0, limit) : Pageable.unpaged();
        var history = seasonId == null
                ? userDailyStatsRepository.findHistoryByUserAndPelada(userId, peladaId, pageable)
                : userDailyStatsRepository.findScopedHistory(userId, peladaId, seasonId, pageable);
        List<PlayerPeladaHistoryDTO.Row> rows = history.stream()
                .map(uds -> PlayerPeladaHistoryDTO.Row.builder()
                        .dailyId(uds.getDaily().getId())
                        .date(uds.getDaily().getDailyDate())
                        .goals(uds.getGoals())
                        .assists(uds.getAssists())
                        .matchesPlayed(uds.getMatchesPlayed())
                        .wins(uds.getWins())
                        .wonSession(uds.isWonSession())
                        .build())
                .collect(Collectors.toList());

        long totalSessions = rows.size();
        if (limit != null && rows.size() == limit) {
            totalSessions = seasonId == null
                    ? userDailyStatsRepository.countHistoryByUserAndPelada(userId, peladaId)
                    : userDailyStatsRepository.countScopedHistory(userId, peladaId, seasonId);
        }

        return PlayerPeladaHistoryDTO.builder()
                .userId(userId)
                .totalSessions(totalSessions)
                .rows(rows)
                .build();
    }

    private Pelada findPelada(Long id) {
        return peladaRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Pelada não encontrada"));
    }
}
