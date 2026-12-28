package com.futspring.backend.domain.pelada.dto;

import java.time.LocalDate;

public record PeladaSeasonRenewalDTO(
        Long seasonId,
        int revision,
        boolean confirmed,
        LocalDate startsOn,
        LocalDate endsOn,
        LocalDate earliestStart,
        LocalDate suggestedStart,
        LocalDate suggestedEnd) {
}
