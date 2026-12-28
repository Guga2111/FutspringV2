package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.pelada.dto.PeladaSeasonRenewalDTO;
import com.futspring.backend.domain.pelada.dto.UpdateSeasonRenewalRequestDTO;
import com.futspring.backend.domain.stats.SeasonSummaryService;
import com.futspring.backend.domain.subscription.SubscriptionGuard;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;

import static com.futspring.backend.domain.pelada.dto.UpdateFirstSeasonRequestDTO.INVALID_DATE;

@Slf4j
@Service
@RequiredArgsConstructor
public class PeladaSeasonRenewalService {

    private static final DateTimeFormatter DISPLAY_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final int BATCH_SIZE = 100;
    private static final ZoneOffset EARLIEST_CALENDAR = ZoneOffset.ofHours(-12);
    private static final ZoneOffset LATEST_CALENDAR = ZoneOffset.ofHours(14);

    private final PeladaRepository peladaRepository;
    private final PeladaSeasonRepository seasonRepository;
    private final UserAuthenticationHelper userAuthHelper;
    private final PeladaAccessHelper accessHelper;
    private final SubscriptionGuard subscriptionGuard;
    private final PlatformTransactionManager transactionManager;
    private final Clock clock;
    private final SeasonSummaryService summaries;
    private final LancesPublicationService publication;

    @Scheduled(cron = "${app.seasons.rollover-cron:0 * * * * *}")
    public void closeAndRenewSeasons() {
        Instant now = clock.instant();
        LocalDate earliestLocalDay = now.atOffset(EARLIEST_CALENDAR).toLocalDate();
        LocalDate latestLocalDay = now.atOffset(LATEST_CALENDAR).toLocalDate();
        LocalDate latestNewYear = latestLocalDay.withDayOfYear(1);
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);
        transaction.setIsolationLevel(TransactionDefinition.ISOLATION_REPEATABLE_READ);
        long afterId = 0;
        while (true) {
            List<Long> ids = seasonRepository.findDuePeladaIds(
                    afterId, earliestLocalDay, latestLocalDay, latestNewYear, PageRequest.ofSize(BATCH_SIZE));
            for (Long id : ids) {
                try {
                    transaction.executeWithoutResult(status -> peladaRepository.findByIdForUpdate(id)
                            .ifPresent(pelada -> closeAndRenew(pelada, now)));
                } catch (RuntimeException e) {
                    log.error("Season rollover failed for pelada {}", id, e);
                }
            }
            if (ids.size() < BATCH_SIZE) return;
            afterId = ids.getLast();
        }
    }

    private void closeAndRenew(Pelada pelada, Instant now) {
        LocalDate today = localDay(pelada, now);
        RenewalWindow window = RenewalWindow.around(seasonRepository.findPeriodsAround(List.of(pelada.getId()), today), today);
        if (window != null && !window.hasConfirmedSuccessor()) {
            PeladaSeason current = window.current();
            while (!today.isBefore(suggestedStart(current)) && window.beforeUpcoming(suggestedEnd(current))) {
                PeladaSeason next = PeladaSeason.successor(pelada, suggestedStart(current), suggestedEnd(current), false);
                current = saveSuccessor(current, next, window.upcoming());
            }
        }
        // An imported next period can start without an insert, including during downtime.
        List<PeladaSeasonRepository.PendingTransition> transitions;
        while (!(transitions = seasonRepository.findStartedPendingTransitions(pelada.getId(), today)).isEmpty()) {
            for (var transition : transitions) {
                seasonRepository.advancePreseason(pelada.getId(), transition.getPreviousId(), transition.getSuccessorId(),
                        transition.getEndsBefore());
            }
        }
        for (PeladaSeason season : seasonRepository
                .findByPeladaIdAndClosedAtIsNullAndEndsBeforeLessThanEqual(pelada.getId(), today)) {
            season.close(now);
        }
        // Read readiness and results from the same transaction snapshot as finalization updates them together.
        for (PeladaSeason season : seasonRepository.findSeasonsReadyForSummary(pelada.getId(), today)) {
            season.recordSummary(summaries.capture(pelada, season.getId()));
        }
        if (pelada.isLancesAutoPublish()) {
            for (PeladaSeason season : seasonRepository.findByPeladaIdAndSummaryIsNotNullAndPublishedAtIsNull(pelada.getId())) {
                publication.publishLocked(pelada, season, now);
            }
        }
    }

    @Transactional
    public PeladaSeasonRenewalDTO updateRenewal(Long peladaId, UpdateSeasonRenewalRequestDTO request, String email) {
        var caller = userAuthHelper.getAuthenticatedUser(email);
        Pelada pelada = peladaRepository.findByIdForUpdate(peladaId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Pelada não encontrada"));
        accessHelper.requireAdmin(pelada, caller);
        subscriptionGuard.requireWritable(pelada);
        LocalDate today = localDay(pelada, clock.instant());
        RenewalWindow window = RenewalWindow.around(seasonRepository.findPeriodsAround(List.of(peladaId), today), today);
        PeladaSeasonRenewalDTO offer = window == null ? null : window.offer(today);
        if (offer == null || !offer.seasonId().equals(request.seasonId()) || offer.revision() != request.revision()) {
            throw new AppException(HttpStatus.CONFLICT, "O período disponível mudou. Confira as datas atuais");
        }
        LocalDate startsOn = parseDate(request.startsOn(), "startsOn");
        LocalDate endsOn = parseDate(request.endsOn(), "endsOn");
        if (startsOn.isBefore(offer.earliestStart())) {
            throw AppException.field("startsOn", "Escolha uma data a partir de " +
                    offer.earliestStart().format(DISPLAY_DATE));
        }
        if (endsOn.isBefore(startsOn)) {
            throw AppException.field("endsOn", "O fim deve ser no início ou depois dele");
        }
        PeladaSeason upcoming = window.upcoming();
        PeladaSeason confirmed;
        if (offer.confirmed() || window.hasAdjacentBackfill()) {
            PeladaSeason following = seasonRepository
                    .findFirstByPeladaIdAndStartsOnAfterOrderByStartsOn(peladaId, upcoming.getStartsOn()).orElse(null);
            if (following != null) requireEndBefore(endsOn, following);
            if (seasonRepository.excludesInPeriodSessions(peladaId, upcoming.getId(), startsOn, endsOn)) {
                throw new AppException(HttpStatus.BAD_REQUEST, "Mantenha no período as sessões já vinculadas à temporada");
            }
            upcoming.confirmRenewal(startsOn, endsOn);
            confirmed = upcoming;
            advancePreseason(window.current(), confirmed, following);
        } else {
            if (upcoming != null) requireEndBefore(endsOn, upcoming);
            confirmed = saveSuccessor(window.current(), PeladaSeason.successor(pelada, startsOn, endsOn, true), upcoming);
        }
        return today.isBefore(startsOn) ? new RenewalWindow(window.current(), confirmed).offer(today) : null;
    }

    PeladaSeason saveSuccessor(PeladaSeason previous, PeladaSeason next, PeladaSeason following) {
        PeladaSeason saved = seasonRepository.save(next);
        advancePreseason(previous, saved, following);
        return saved;
    }

    private void advancePreseason(PeladaSeason previous, PeladaSeason next, PeladaSeason following) {
        advancePreseason(previous, next);
        // An imported calendar can be the next period once the intervening default is saved.
        if (!defaultAvailable(next, following)) {
            advancePreseason(next, following);
        }
    }

    private void advancePreseason(PeladaSeason previous, PeladaSeason next) {
        seasonRepository.advancePreseason(previous.getPelada().getId(), previous.getId(), next.getId(), next.getEndsBefore());
    }

    static boolean defaultAvailable(PeladaSeason previous, PeladaSeason upcoming) {
        return upcoming == null || (!upcoming.isConfirmedRenewal() && suggestedEnd(previous).isBefore(upcoming.getStartsOn()));
    }

    static PeladaSeasonRenewalDTO offer(List<PeladaSeason> periods, LocalDate today) {
        RenewalWindow window = RenewalWindow.around(periods, today);
        return window == null ? null : window.offer(today);
    }

    private record RenewalWindow(PeladaSeason current, PeladaSeason upcoming) {
        static RenewalWindow around(List<PeladaSeason> periods, LocalDate today) {
            if (periods.isEmpty() || today.isBefore(periods.getFirst().getStartsOn())) return null;
            return new RenewalWindow(periods.getFirst(), periods.size() == 2 ? periods.getLast() : null);
        }

        boolean hasConfirmedSuccessor() {
            return upcoming != null && upcoming.isConfirmedRenewal();
        }

        boolean hasAdjacentBackfill() {
            // An adjacent unconfirmed calendar may come from V26 or session assignment before rollover.
            return upcoming != null && !upcoming.isFirstSeason() && !upcoming.isConfirmedRenewal()
                    && upcoming.getStartsOn().equals(suggestedStart(current));
        }

        boolean beforeUpcoming(LocalDate endsOn) {
            return upcoming == null || endsOn.isBefore(upcoming.getStartsOn());
        }

        PeladaSeasonRenewalDTO offer(LocalDate today) {
            if (upcoming != null && (upcoming.isFirstSeason() || upcoming.getClosedAt() != null)) return null;
            boolean confirmed = hasConfirmedSuccessor();
            LocalDate defaultStart = suggestedStart(current);
            if (!confirmed && (today.isBefore(current.endsOn()) || !today.isBefore(defaultStart))) return null;

            PeladaSeason target = confirmed ? upcoming : current;
            LocalDate defaultEnd = hasAdjacentBackfill() ? upcoming.endsOn() : suggestedEnd(current);
            LocalDate earliest = today.isAfter(current.getEndsBefore()) ? today : current.getEndsBefore();
            return new PeladaSeasonRenewalDTO(target.getId(), target.getPeriodRevision(), confirmed,
                    confirmed ? upcoming.getStartsOn() : defaultStart, confirmed ? upcoming.endsOn() : defaultEnd,
                    earliest, defaultStart, defaultEnd);
        }
    }

    private static void requireEndBefore(LocalDate endsOn, PeladaSeason next) {
        if (!endsOn.isBefore(next.getStartsOn())) {
            throw AppException.field("endsOn", "Escolha um fim anterior ao próximo período, que começa em "
                    + next.getStartsOn().format(DISPLAY_DATE));
        }
    }

    static LocalDate suggestedStart(PeladaSeason previous) {
        return previous.endsOn().withDayOfYear(1).plusYears(1);
    }

    static LocalDate suggestedEnd(PeladaSeason previous) {
        return previous.endsOn().plusYears(1);
    }

    static LocalDate localDay(Pelada pelada, Instant now) {
        return now.atZone(ZoneId.of(pelada.getTimeZone())).toLocalDate();
    }

    private static LocalDate parseDate(String value, String field) {
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            throw AppException.field(field, INVALID_DATE);
        }
    }
}
