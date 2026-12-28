package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.pelada.dto.PeladaSeasonCatalogDTO;
import com.futspring.backend.domain.pelada.dto.PeladaSeasonCatalogDTO.Season;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

@Component
@RequiredArgsConstructor
public class PeladaSeasonCatalog {

    private final PeladaSeasonRepository repository;
    private final Clock clock;

    private final PeladaRepository peladaRepository;
    private final PeladaAccessHelper access;
    private final UserAuthenticationHelper authentication;

    @Transactional(readOnly = true)
    public PeladaSeasonCatalogDTO list(Long peladaId, int page, String email) {
        var caller = authentication.getAuthenticatedUser(email);
        Pelada pelada = peladaRepository.findById(peladaId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Pelada não encontrada"));
        access.requireMember(pelada, caller);
        if (page < 0 || page > 10_000) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Página de temporadas inválida");
        }
        LocalDate today = LocalDate.now(clock.withZone(ZoneId.of(pelada.getTimeZone())));
        var started = repository.findByPeladaIdAndStartsOnLessThanEqualOrderByStartsOnDesc(
                pelada.getId(), today, PageRequest.of(page, 20));
        PeladaSeason latest = page == 0 && started.hasContent()
                ? started.getContent().getFirst()
                : repository.findFirstByPeladaIdAndStartsOnLessThanEqualOrderByStartsOnDesc(pelada.getId(), today)
                        .orElse(null);
        if (latest == null) {
            latest = repository.findFirstByPeladaIdAndStartsOnAfterOrderByStartsOn(pelada.getId(), today).orElse(null);
        }
        boolean interseason = latest != null && !today.isBefore(latest.getEndsBefore());
        return new PeladaSeasonCatalogDTO(latest == null ? null : toDto(latest), interseason,
                started.map(PeladaSeasonCatalog::toDto).getContent(), started.hasNext());
    }

    // A missing parameter retains the original view. Zero is an explicit all-time selection.
    public PeladaSeason resolve(Pelada pelada, Long seasonId) {
        if (seasonId == null || seasonId == 0) return null;
        if (seasonId < 0) throw new AppException(HttpStatus.BAD_REQUEST, "Temporada inválida");
        return repository.findByIdAndPeladaId(seasonId, pelada.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Temporada não encontrada nesta pelada"));
    }

    private static Season toDto(PeladaSeason season) {
        return new Season(season.getId(), season.getStartsOn(), season.getEndsBefore().minusDays(1));
    }
}
