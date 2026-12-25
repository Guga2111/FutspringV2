package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.Daily.SeasonKind;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static com.futspring.backend.domain.pelada.PeladaSeasonRenewalService.defaultAvailable;
import static com.futspring.backend.domain.pelada.PeladaSeasonRenewalService.suggestedEnd;
import static com.futspring.backend.domain.pelada.PeladaSeasonRenewalService.suggestedStart;

@Service
@RequiredArgsConstructor
public class PeladaSeasonAssignmentService {

    private final PeladaSeasonRepository seasons;
    private final PeladaSeasonRenewalService renewal;

    /** The caller holds the pelada lock through assignment and insertion. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Daily prepareDaily(Pelada pelada, LocalDate date, String time) {
        Daily.DailyBuilder daily = Daily.builder().pelada(pelada).dailyDate(date).dailyTime(time);
        PeladaSeason previous = seasons.findFirstByPeladaIdAndStartsOnLessThanEqualOrderByStartsOnDesc(pelada.getId(), date)
                .orElse(null);
        if (previous == null) {
            return daily.seasonKind(SeasonKind.FRIENDLY).build();
        }
        if (date.isBefore(previous.getEndsBefore())) {
            return regular(daily, previous);
        }

        PeladaSeason next = seasons.findFirstByPeladaIdAndStartsOnAfterOrderByStartsOn(pelada.getId(), previous.getStartsOn())
                .orElse(null);
        boolean defaultAvailable = defaultAvailable(previous, next);
        if (defaultAvailable && !date.isBefore(suggestedStart(previous)) && !date.isAfter(suggestedEnd(previous))) {
            PeladaSeason projected = PeladaSeason.successor(pelada, suggestedStart(previous), suggestedEnd(previous), false);
            return regular(daily, renewal.saveSuccessor(previous, projected, next));
        }
        if (pelada.getInterseasonPolicy() == InterseasonPolicy.FRIENDLY) {
            return daily.seasonKind(SeasonKind.FRIENDLY).build();
        }
        daily.seasonKind(SeasonKind.PRESEASON);
        if (defaultAvailable) {
            return daily.preseasonAfterId(previous.getId()).build();
        }
        return daily.seasonId(next.getId()).build();
    }

    private static Daily regular(Daily.DailyBuilder daily, PeladaSeason season) {
        return daily.seasonKind(SeasonKind.REGULAR).seasonId(season.getId()).build();
    }
}
