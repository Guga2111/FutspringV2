package com.futspring.backend.domain.pelada.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record LancesEditionPageDTO(List<Edition> editions, boolean hasMore) {

    public record Edition(long seasonId, LocalDate startsOn, LocalDate endsOn, Instant publishedAt,
                          String title, LancesCoverDTO cover) {
    }
}
