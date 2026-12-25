package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.PeladaSeasonCatalog;
import org.springframework.transaction.annotation.Isolation;
import com.futspring.backend.domain.pelada.member.PeladaMensalistaRepository;
import com.futspring.backend.domain.pelada.PeladaRepository;
import com.futspring.backend.domain.stats.dto.PeladaAttendanceDTO;
import com.futspring.backend.domain.stats.model.UserDailyStatsRepository;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    public static final int PERIOD_MONTHS = 6;

    private final PeladaRepository peladaRepository;
    private final UserAuthenticationHelper userAuthHelper;
    private final PeladaAccessHelper accessHelper;
    private final DailyRepository dailyRepository;
    private final UserDailyStatsRepository userDailyStatsRepository;
    private final PeladaMensalistaRepository mensalistaRepository;
    private final Clock clock;
    private final PeladaSeasonCatalog seasons;

    // Presence = being on a team of a finalized session (a UserDailyStats row); the denominator is every
    // finalized session of the pelada in the last PERIOD_MONTHS months. Constant number of queries.
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PeladaAttendanceDTO getAttendanceRanking(Long peladaId, Long seasonId, String callerEmail) {
        User caller = userAuthHelper.getAuthenticatedUser(callerEmail);
        Pelada pelada = peladaRepository.findById(peladaId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Pelada não encontrada"));
        accessHelper.requireMember(pelada, caller);

        LocalDate from;
        LocalDate to;
        long totalSessions;
        List<Object[]> counts;
        if (seasonId == null) {
            to = LocalDate.now(clock.withZone(ZoneId.of(pelada.getTimeZone())));
            from = to.minusMonths(PERIOD_MONTHS);
            totalSessions = dailyRepository.countByPeladaAndStatusInRange(peladaId, DailyStatus.FINISHED, from, to);
            counts = userDailyStatsRepository.countAttendanceByUser(peladaId, DailyStatus.FINISHED, from, to);
        } else {
            var season = seasons.resolve(pelada, seasonId);
            var period = dailyRepository.summarizeAttendance(peladaId, seasonId);
            from = season == null ? period.getFirstDate() : season.getStartsOn();
            to = season == null ? period.getLastDate() : season.getEndsBefore().minusDays(1);
            totalSessions = period.getTotal();
            counts = userDailyStatsRepository.countScopedAttendance(peladaId, seasonId);
        }
        Map<Long, Long> attendedByUserId = counts.stream()
                .collect(Collectors.toMap(row -> (Long) row[0], row -> ((Number) row[1]).longValue()));
        Set<Long> mensalistaIds = mensalistaRepository.findUserIdsByPelada(pelada);

        // Former members who played in the period are left out
        List<PeladaAttendanceDTO.Row> rows = pelada.getMembers().stream()
                .map(member -> {
                    long attended = attendedByUserId.getOrDefault(member.getId(), 0L);
                    return PeladaAttendanceDTO.Row.builder()
                            .userId(member.getId())
                            .username(member.getUsername())
                            .userImage(member.getImage())
                            .sessionsAttended(attended)
                            .rate(totalSessions == 0 ? 0 : attended / (double) totalSessions)
                            .isMensalista(mensalistaIds.contains(member.getId()))
                            .build();
                })
                .sorted(Comparator.comparingDouble(PeladaAttendanceDTO.Row::rate).reversed()
                        .thenComparing(Comparator.comparingLong(PeladaAttendanceDTO.Row::sessionsAttended).reversed())
                        .thenComparing(PeladaAttendanceDTO.Row::username, String.CASE_INSENSITIVE_ORDER))
                .collect(Collectors.toList());

        return PeladaAttendanceDTO.builder()
                .from(from)
                .to(to)
                .totalSessions(totalSessions)
                .rows(rows)
                .build();
    }
}
