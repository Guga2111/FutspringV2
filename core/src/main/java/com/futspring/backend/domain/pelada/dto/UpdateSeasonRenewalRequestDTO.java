package com.futspring.backend.domain.pelada.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import static com.futspring.backend.domain.pelada.dto.UpdateFirstSeasonRequestDTO.DATE_FORMAT;
import static com.futspring.backend.domain.pelada.dto.UpdateFirstSeasonRequestDTO.INVALID_DATE;

public record UpdateSeasonRenewalRequestDTO(
        @NotNull(message = "Informe a temporada") @Positive(message = "Temporada inválida") Long seasonId,
        @NotNull(message = "Informe a revisão do período") @PositiveOrZero(message = "Revisão inválida") Integer revision,
        @NotBlank(message = "Escolha o início da temporada") @Pattern(regexp = DATE_FORMAT, message = INVALID_DATE) String startsOn,
        @NotBlank(message = "Escolha o fim da temporada") @Pattern(regexp = DATE_FORMAT, message = INVALID_DATE) String endsOn) {
}
