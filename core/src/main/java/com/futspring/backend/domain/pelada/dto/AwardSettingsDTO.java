package com.futspring.backend.domain.pelada.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.hibernate.validator.constraints.UniqueElements;

import java.util.List;

public record AwardSettingsDTO(
        @NotNull(message = "Informe os prêmios ativos")
        @Size(max = 8, message = "Selecione até oito prêmios")
        @UniqueElements(message = "Selecione cada prêmio apenas uma vez")
        List<@NotNull(message = "Prêmio inválido") String> enabledAwards
) {}
