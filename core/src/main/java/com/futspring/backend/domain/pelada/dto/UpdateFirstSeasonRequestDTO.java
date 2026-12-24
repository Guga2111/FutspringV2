package com.futspring.backend.domain.pelada.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record UpdateFirstSeasonRequestDTO(
        @NotBlank(message = "Escolha o fim da primeira temporada")
        @Pattern(regexp = DATE_FORMAT, message = INVALID_DATE)
        String firstSeasonEndsOn) {

    public static final String DATE_FORMAT = "[0-9]{4}-[0-9]{2}-[0-9]{2}";
    public static final String INVALID_DATE = "Informe uma data válida (AAAA-MM-DD)";
}
