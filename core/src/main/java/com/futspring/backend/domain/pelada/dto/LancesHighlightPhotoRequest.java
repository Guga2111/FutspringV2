package com.futspring.backend.domain.pelada.dto;

import com.futspring.backend.domain.pelada.award.AwardType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

public record LancesHighlightPhotoRequest(
        @NotNull AwardType awardType,
        @NotNull @Positive Long userId,
        @Positive Long dailyId,
        @Pattern(regexp = "[A-Za-z0-9._-]{1,255}") String image,
        @NotNull @Min(0) @Max(100) Integer x,
        @NotNull @Min(0) @Max(100) Integer y,
        @NotNull @Min(100) @Max(300) Integer zoom) {
}
