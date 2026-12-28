package com.futspring.backend.domain.pelada.dto;

import java.time.LocalDate;
import java.util.List;

public record PeladaSeasonCatalogDTO(
        Season defaultSeason,
        boolean interseason,
        List<Season> seasons,
        boolean hasMore) {
    public record Season(Long id, LocalDate startsOn, LocalDate endsOn) {}
}
