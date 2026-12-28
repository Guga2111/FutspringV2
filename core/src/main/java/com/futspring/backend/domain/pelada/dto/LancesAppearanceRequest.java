package com.futspring.backend.domain.pelada.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record LancesAppearanceRequest(
        @Size(max = 32, message = "O título deve ter até 32 caracteres")
        @Pattern(regexp = "[^\\p{Cc}]*", message = "O título deve ter apenas caracteres de texto") String title,
        @NotNull CoverSource source,
        @Positive Long dailyId,
        @NotNull @Min(0) @Max(100) Integer x,
        @NotNull @Min(0) @Max(100) Integer y,
        @NotNull @Min(100) @Max(300) Integer zoom) {

    public enum CoverSource { KEEP, REMOVE, GALLERY, UPLOAD }
}
