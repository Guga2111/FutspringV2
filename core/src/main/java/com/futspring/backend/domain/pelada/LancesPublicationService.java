package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.pelada.dto.LancesEditionPageDTO;
import com.futspring.backend.domain.pelada.dto.LancesSettingsDTO;
import com.futspring.backend.domain.pelada.summary.LancesPublishedEvent;
import com.futspring.backend.domain.subscription.SubscriptionGuard;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
@RequiredArgsConstructor
public class LancesPublicationService {

    private final PeladaRepository peladas;
    private final PeladaSeasonRepository seasons;
    private final UserAuthenticationHelper authentication;
    private final PeladaAccessHelper access;
    private final SubscriptionGuard subscriptionGuard;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public LancesEditionPageDTO list(long peladaId, int page, String email) {
        User caller = authentication.getAuthenticatedUser(email);
        Pelada pelada = peladas.findById(peladaId).orElseThrow(LancesPublicationService::peladaNotFound);
        access.requireMember(pelada, caller);
        if (page < 0 || page > 10_000) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Página de edições inválida");
        }

        var editions = seasons.findLancesEditions(peladaId, access.isAdmin(pelada, caller), PageRequest.of(page, 20));
        return new LancesEditionPageDTO(editions.map(edition -> new LancesEditionPageDTO.Edition(
                edition.getSeasonId(), edition.getStartsOn(), edition.getEndsBefore().minusDays(1),
                edition.getPublishedAt())).getContent(), editions.hasNext());
    }

    @Transactional(readOnly = true)
    public LancesSettingsDTO getSettings(long peladaId, String email) {
        User caller = authentication.getAuthenticatedUser(email);
        Pelada pelada = peladas.findById(peladaId).orElseThrow(LancesPublicationService::peladaNotFound);
        access.requireAdmin(pelada, caller);
        return new LancesSettingsDTO(pelada.isLancesAutoPublish(), pelada.isLancesNotifyMembers());
    }

    @Transactional
    public LancesSettingsDTO updateSettings(long peladaId, LancesSettingsDTO settings, String email) {
        Pelada pelada = requireWritableAdmin(peladaId, email);
        pelada.setLancesAutoPublish(settings.autoPublish());
        pelada.setLancesNotifyMembers(settings.notifyMembers());
        return settings;
    }

    @Transactional
    public LancesEditionPageDTO.Edition publish(long peladaId, long seasonId, String email) {
        Pelada pelada = requireWritableAdmin(peladaId, email);
        if (seasonId <= 0) throw new AppException(HttpStatus.BAD_REQUEST, "Temporada inválida");
        PeladaSeason season = seasons.findByIdAndPeladaId(seasonId, peladaId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Temporada não encontrada nesta pelada"));
        if (season.getSummary() == null) {
            throw new AppException(HttpStatus.CONFLICT, "O resumo da temporada ainda não está pronto");
        }

        publishLocked(pelada, season, clock.instant());
        return new LancesEditionPageDTO.Edition(seasonId, season.getStartsOn(), season.endsOn(), season.getPublishedAt());
    }

    // The caller holds the pelada write lock, and the snapshot is ready in this transaction.
    void publishLocked(Pelada pelada, PeladaSeason season, Instant now) {
        if (season.getPublishedAt() != null) return;
        Instant publishedAt = now.truncatedTo(ChronoUnit.MICROS);
        season.publish(publishedAt);
        if (pelada.isLancesNotifyMembers()) {
            events.publishEvent(new LancesPublishedEvent(pelada, season.getId(), publishedAt));
        }
    }

    private Pelada requireWritableAdmin(long peladaId, String email) {
        User caller = authentication.getAuthenticatedUser(email);
        Pelada pelada = peladas.findByIdForUpdate(peladaId).orElseThrow(LancesPublicationService::peladaNotFound);
        access.requireAdmin(pelada, caller);
        subscriptionGuard.requireWritable(pelada);
        return pelada;
    }

    private static AppException peladaNotFound() {
        return new AppException(HttpStatus.NOT_FOUND, "Pelada não encontrada");
    }
}
