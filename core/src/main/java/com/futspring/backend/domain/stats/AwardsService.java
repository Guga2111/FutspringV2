package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.award.AwardType;
import com.futspring.backend.domain.pelada.PeladaSeasonCatalog;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import com.futspring.backend.domain.stats.dto.PeladaAwardsDTO.AwardCategoryDTO;
import com.futspring.backend.domain.stats.dto.PeladaAwardsDTO.AwardWinnerDTO;
import com.futspring.backend.domain.stats.dto.PeladaAwardsDTO;
import com.futspring.backend.domain.stats.model.DailyAwardRepository;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository.SeasonTotals;
import com.futspring.backend.domain.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class AwardsService {

    private final PeladaRepository peladaRepository;
    private final UserAuthenticationHelper userAuthHelper;
    private final PeladaAccessHelper accessHelper;
    private final DailyAwardRepository dailyAwardRepository;
    private final PeladaSeasonCatalog seasons;

    private final UserDailyStatsRepository stats;
    private final DailyRepository dailies;

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PeladaAwardsDTO getAwards(Long peladaId, Long seasonId, String callerEmail) {
        User caller = userAuthHelper.getAuthenticatedUser(callerEmail);
        Pelada pelada = peladaRepository.findById(peladaId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Pelada não encontrada"));
        accessHelper.requireMember(pelada, caller);

        var season = seasons.resolve(pelada, seasonId);
        return calculate(pelada, season == null ? 0 : season.getId()).awards();
    }

    record Calculation(PeladaAwardsDTO awards, List<SeasonTotals> totals) {
    }

    Calculation calculate(Pelada pelada, long periodId) {
        Long peladaId = pelada.getId();
        List<AwardType> enabled = pelada.enabledAwards();
        if (enabled.isEmpty()) {
            return new Calculation(new PeladaAwardsDTO(0, 0, List.of()), List.of());
        }

        Map<AwardType, List<AwardWinnerDTO>> recorded = new EnumMap<>(AwardType.class);
        var winners = periodId == 0 ? dailyAwardRepository.countWinnersByPelada(peladaId)
                : dailyAwardRepository.countSeasonWinners(peladaId, periodId);
        for (Object[] row : winners) {
            AwardType type = AwardType.valueOf((String) row[0]);
            recorded.computeIfAbsent(type, key -> new ArrayList<>()).add(AwardWinnerDTO.builder()
                    .userId(((Number) row[1]).longValue())
                    .username((String) row[2])
                    .userImage((String) row[3])
                    .count(((Number) row[4]).intValue())
                    .build());
        }

        List<SeasonTotals> totals = enabled.stream().allMatch(AwardsService::isVoted)
                ? List.of() : stats.aggregateSeason(peladaId, periodId, null);
        long validSessions = enabled.contains(AwardType.MAIS_PRESENTE)
                ? dailies.summarizeAttendance(peladaId, periodId).getTotal() : 0;
        List<AwardCategoryDTO> categories = enabled.stream()
                .map(type -> buildCategory(type, isVoted(type) ? recorded.getOrDefault(type, List.of())
                        : totals.stream().map(row -> toWinner(type, row, validSessions))
                                .filter(winner -> winner.count() > 0).toList()))
                .toList();

        int totalDistributed = enabled.stream()
                .flatMap(type -> recorded.getOrDefault(type, List.of()).stream())
                .mapToInt(AwardWinnerDTO::count)
                .sum();

        var awards = PeladaAwardsDTO.builder()
                .totalCategories(categories.size())
                .totalAwardsDistributed(totalDistributed)
                .categories(categories)
                .build();
        return new Calculation(awards, totals);
    }

    private static boolean isVoted(AwardType type) {
        return type == AwardType.PUSKAS || type == AwardType.BOLA_MURCHA;
    }

    private static AwardWinnerDTO toWinner(AwardType type, SeasonTotals row, long validSessions) {
        var scores = new AwardScores(row.getGoals(), row.getAssists(), row.getMatchWins(),
                row.getSessions(), row.getSessionWins());
        int count = Math.toIntExact(scores.score(type));
        return AwardWinnerDTO.builder()
                .userId(row.getUserId())
                .username(row.getUsername())
                .userImage(row.getUserImage())
                .count(count)
                .attendancePercentage(type == AwardType.MAIS_PRESENTE && validSessions > 0
                        ? (int) Math.round(100.0 * count / validSessions) : null)
                .build();
    }

    private AwardCategoryDTO buildCategory(AwardType type, List<AwardWinnerDTO> winners) {
        List<AwardWinnerDTO> sorted = winners.stream()
                .sorted(Comparator.comparingInt(AwardWinnerDTO::count).reversed()
                        .thenComparing(AwardWinnerDTO::username, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(AwardWinnerDTO::userId))
                .toList();
        return AwardCategoryDTO.builder()
                .type(type.name())
                .name(type.label())
                .description(type.criterion())
                .topWinners(sorted)
                .build();
    }
}
