package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.pelada.dto.PeladaSeasonRenewalDTO;
import com.futspring.backend.domain.pelada.dto.UpdateSeasonRenewalRequestDTO;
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
    private static final ZoneOffset LATEST_CALENDAR = ZoneOffset.ofHours(14);

    private final PeladaRepository peladaRepository;
    private final PeladaSeasonRepository seasonRepository;
    private final UserAuthenticationHelper userAuthHelper;
    private final PeladaAccessHelper accessHelper;
    private final SubscriptionGuard subscriptionGuard;
    private final PlatformTransactionManager transactionManager;
    private final Clock clock;

    @Scheduled(cron = "0 * * * * *")
    public void closeAndRenewSeasons() {
        Instant now = clock.instant();
        LocalDate latestLocalDay = now.atOffset(LATEST_CALENDAR).toLocalDate();
        LocalDate latestNewYear = latestLocalDay.withDayOfYear(1);
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);
        long afterId = 0;
        while (true) {
            List<Long> ids = seasonRepository.findDuePeladaIds(
                    afterId, latestLocalDay, latestNewYear, PageRequest.ofSize(BATCH_SIZE));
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
        seasonRepository.closeEndedPeriods(pelada.getId(), today, now);
        PeladaSeason latest = seasonRepository.findFirstByPeladaIdOrderByStartsOnDesc(pelada.getId()).orElse(null);
        while (latest != null && !today.isBefore(suggestedStart(latest))) {
            PeladaSeason next = PeladaSeason.successor(pelada, suggestedStart(latest), suggestedEnd(latest), false);
            if (!today.isBefore(next.getEndsBefore())) next.close(now);
            latest = seasonRepository.save(next);
        }
    }

    @Transactional
    public PeladaSeasonRenewalDTO updateRenewal(Long peladaId, UpdateSeasonRenewalRequestDTO request, String email) {
        var caller = userAuthHelper.getAuthenticatedUser(email);
        Pelada pelada = peladaRepository.findByIdForUpdate(peladaId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Pelada não encontrada"));
        accessHelper.requireAdmin(pelada, caller);
        subscriptionGuard.requireWritable(pelada);
        List<PeladaSeason> periods = seasonRepository.findLatestPeriods(List.of(peladaId));
        LocalDate today = localDay(pelada, clock.instant());
        PeladaSeasonRenewalDTO offer = offer(periods, today);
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
        PeladaSeason previous = offer.confirmed() ? periods.get(1) : periods.getFirst();
        PeladaSeason confirmed;
        if (offer.confirmed()) {
            confirmed = periods.getFirst();
            confirmed.changePeriod(startsOn, endsOn);
        } else {
            confirmed = seasonRepository.save(PeladaSeason.successor(pelada, startsOn, endsOn, true));
        }
        return today.isBefore(startsOn) ? toOffer(confirmed, previous, today, true) : null;
    }

    static PeladaSeasonRenewalDTO offer(List<PeladaSeason> periods, LocalDate today) {
        if (periods.isEmpty()) return null;
        PeladaSeason latest = periods.getFirst();
        if (today.isBefore(latest.getStartsOn()) && latest.isConfirmedRenewal() && periods.size() > 1) {
            PeladaSeason previous = periods.get(1);
            return toOffer(latest, previous, today, true);
        }
        if (today.isBefore(latest.endsOn()) || !today.isBefore(suggestedStart(latest))) return null;
        return toOffer(latest, latest, today, false);
    }

    private static PeladaSeasonRenewalDTO toOffer(PeladaSeason target, PeladaSeason previous, LocalDate today,
                                                 boolean confirmed) {
        LocalDate defaultStart = suggestedStart(previous);
        LocalDate defaultEnd = suggestedEnd(previous);
        LocalDate earliest = today.isAfter(previous.getEndsBefore()) ? today : previous.getEndsBefore();
        return new PeladaSeasonRenewalDTO(target.getId(), target.getPeriodRevision(), confirmed,
                confirmed ? target.getStartsOn() : defaultStart, confirmed ? target.endsOn() : defaultEnd,
                earliest, defaultStart, defaultEnd);
    }

    private static LocalDate suggestedStart(PeladaSeason previous) {
        return previous.endsOn().withDayOfYear(1).plusYears(1);
    }

    private static LocalDate suggestedEnd(PeladaSeason previous) {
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
