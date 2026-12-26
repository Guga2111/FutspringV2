package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.daily.DailyRepository.MonthlyResults;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.domain.pelada.PeladaSeasonCatalog;
import com.futspring.backend.domain.pelada.award.AwardType;
import com.futspring.backend.domain.pelada.dto.PeladaSeasonSummaryDTO;
import com.futspring.backend.domain.pelada.summary.SeasonSummary;
import com.futspring.backend.domain.pelada.summary.SeasonSummary.MonthlyRecord;
import com.futspring.backend.domain.stats.dto.PeladaAwardsDTO.AwardWinnerDTO;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import com.futspring.backend.domain.user.UserRepository.ActiveUsername;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SeasonSummaryService {

    private final DailyRepository dailies;
    private final UserDailyStatsRepository stats;
    private final AwardsService awards;
    private final PeladaRepository peladas;
    private final PeladaSeasonCatalog seasons;
    private final UserRepository users;
    private final PeladaAccessHelper access;
    private final UserAuthenticationHelper authentication;

    @Transactional(propagation = Propagation.MANDATORY)
    public SeasonSummary capture(Pelada pelada, long seasonId) {
        long peladaId = pelada.getId();
        var results = dailies.summarizeSeasonByMonth(peladaId, seasonId);
        var players = stats.countSeasonPlayersByMonth(peladaId, seasonId);
        var categories = awards.calculate(pelada, seasonId).categories().stream()
                .map(category -> new SeasonSummary.Award(AwardType.valueOf(category.type()),
                        AwardScores.leaders(category.topWinners(), AwardWinnerDTO::count).stream()
                                .map(winner -> new SeasonSummary.Winner(
                                        winner.userId(), winner.count(), winner.attendancePercentage()))
                                .toList()))
                .toList();

        // dailyDate is already civil time in the pelada, including preseason sessions linked to this season.
        var monthsWithMatches = results.stream().filter(row -> row.getMatches() > 0).toList();
        long mostGoals = monthsWithMatches.stream().mapToLong(MonthlyResults::getGoals).max().orElse(0);
        var goalRecords = monthsWithMatches.stream().filter(row -> row.getGoals() == mostGoals)
                .map(row -> new MonthlyRecord(
                        YearMonth.of(row.getCalendarYear(), row.getCalendarMonth()).toString(), row.getGoals()))
                .toList();
        var playerRecords = players.stream().map(row -> new MonthlyRecord(
                YearMonth.of(row.getCalendarYear(), row.getCalendarMonth()).toString(), row.getPlayers())).toList();
        return new SeasonSummary(
                results.stream().mapToLong(MonthlyResults::getSessions).sum(),
                results.stream().mapToLong(MonthlyResults::getMatches).sum(),
                results.stream().mapToLong(MonthlyResults::getGoals).sum(),
                goalRecords,
                AwardScores.leaders(playerRecords, MonthlyRecord::count),
                categories);
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PeladaSeasonSummaryDTO getSummary(Long peladaId, long seasonId, String email) {
        User caller = authentication.getAuthenticatedUser(email);
        Pelada pelada = peladas.findById(peladaId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Pelada não encontrada"));
        access.requireMember(pelada, caller);
        if (seasonId <= 0) throw new AppException(HttpStatus.BAD_REQUEST, "Temporada inválida");

        var season = seasons.resolve(pelada, seasonId);
        SeasonSummary summary = season.getSummary();
        if (summary == null || (season.getPublishedAt() == null && !access.isAdmin(pelada, caller))) return null;

        var winnerIds = summary.awards().stream().flatMap(award -> award.winners().stream())
                .map(SeasonSummary.Winner::userId).distinct().toList();
        Map<Long, String> usernames = winnerIds.isEmpty() ? Map.of()
                : users.findByIdInAndDeletedAtIsNull(winnerIds).stream()
                        .collect(Collectors.toMap(ActiveUsername::getId, ActiveUsername::getUsername));
        var categories = summary.awards().stream().map(award -> new PeladaSeasonSummaryDTO.Award(award.type(),
                award.winners().stream().map(winner -> toWinner(winner, usernames)).toList())).toList();
        return new PeladaSeasonSummaryDTO(seasonId, season.getStartsOn(), season.getEndsBefore().minusDays(1),
                season.getPublishedAt(), season.getEditionTitle(), season.lancesCover(), summary.sessions(), summary.matches(), summary.goals(),
                summary.goalRecords(), summary.playerRecords(), categories);
    }

    private static PeladaSeasonSummaryDTO.Winner toWinner(SeasonSummary.Winner winner, Map<Long, String> usernames) {
        String username = usernames.get(winner.userId());
        return new PeladaSeasonSummaryDTO.Winner(username == null ? null : winner.userId(),
                username == null ? "Jogador removido" : username, winner.count(), winner.attendancePercentage());
    }
}
