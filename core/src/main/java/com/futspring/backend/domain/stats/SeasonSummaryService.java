package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.daily.DailyRepository.MonthlyResults;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.domain.pelada.PeladaSeasonCatalog;
import com.futspring.backend.domain.pelada.award.AwardType;
import com.futspring.backend.domain.pelada.dto.LancesCoverDTO;
import com.futspring.backend.domain.pelada.dto.PeladaSeasonSummaryDTO;
import com.futspring.backend.domain.pelada.summary.LancesHighlightPhoto;
import com.futspring.backend.domain.pelada.summary.SeasonSummary;
import com.futspring.backend.domain.pelada.summary.SeasonSummary.MonthlyRecord;
import com.futspring.backend.domain.pelada.summary.SeasonSummary.Playmaker;
import com.futspring.backend.domain.stats.dto.PeladaAwardsDTO.AwardWinnerDTO;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import com.futspring.backend.domain.user.UserRepository.SeasonWinnerProfile;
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
import java.util.Set;
import java.util.function.Function;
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
        var calculation = awards.calculate(pelada, seasonId);
        var totals = calculation.totals().stream().collect(Collectors.toMap(
                UserDailyStatsRepository.SeasonTotals::getUserId, Function.identity()));
        var categories = calculation.awards().categories().stream()
                .map(category -> {
                    var type = AwardType.valueOf(category.type());
                    var leaders = AwardScores.leaders(category.topWinners(), AwardWinnerDTO::count);
                    return new SeasonSummary.Award(type, leaders.stream().map(winner -> {
                        var row = totals.get(winner.userId());
                        var playmaker = type == AwardType.PLAYMAKER
                                ? new Playmaker(row.getGoals(), row.getAssists()) : null;
                        return new SeasonSummary.Winner(
                                winner.userId(), winner.count(), winner.attendancePercentage(), playmaker);
                    }).toList());
                })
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
        Map<Long, SeasonWinnerProfile> profiles = winnerIds.isEmpty() ? Map.of()
                : users.findSeasonWinnerProfiles(winnerIds, caller.getId()).stream()
                        .collect(Collectors.toMap(SeasonWinnerProfile::getId, profile -> profile));
        var photos = season.getHighlightPhotos().stream().filter(photo -> profiles.containsKey(photo.userId())).toList();
        Set<String> available = photos.isEmpty() ? Set.of() : Set.copyOf(dailies.findAvailableGalleryImages(
                peladaId, photos.stream().map(LancesHighlightPhoto::image).distinct().toList()));
        var photosByAward = photos.stream().collect(Collectors.groupingBy(LancesHighlightPhoto::awardType,
                Collectors.toMap(LancesHighlightPhoto::userId, photo -> photo)));
        var categories = summary.awards().stream().map(award -> {
            var selections = photosByAward.getOrDefault(award.type(), Map.of());
            return new PeladaSeasonSummaryDTO.Award(award.type(), award.winners().stream()
                    .map(winner -> toWinner(winner, profiles.get(winner.userId()), selections.get(winner.userId()), available))
                    .toList());
        }).toList();
        return new PeladaSeasonSummaryDTO(seasonId, season.getStartsOn(), season.getEndsBefore().minusDays(1),
                season.getPublishedAt(), season.getEditionTitle(), season.lancesCover(), summary.sessions(), summary.matches(), summary.goals(),
                summary.goalRecords(), summary.playerRecords(), categories);
    }

    private static PeladaSeasonSummaryDTO.Winner toWinner(SeasonSummary.Winner winner, SeasonWinnerProfile profile,
                                                          LancesHighlightPhoto selection, Set<String> available) {
        if (profile == null) {
            return new PeladaSeasonSummaryDTO.Winner(null, "Jogador removido", winner.count(),
                    winner.attendancePercentage(), null, null, false, winner.playmaker());
        }
        boolean unavailable = selection != null && !available.contains(selection.image());
        var photo = selection == null || unavailable ? null
                : new LancesCoverDTO(selection.image(), selection.x(), selection.y(), selection.zoom());
        return new PeladaSeasonSummaryDTO.Winner(profile.getId(), profile.getUsername(), winner.count(),
                winner.attendancePercentage(), profile.getImage(), photo, unavailable, winner.playmaker());
    }
}
