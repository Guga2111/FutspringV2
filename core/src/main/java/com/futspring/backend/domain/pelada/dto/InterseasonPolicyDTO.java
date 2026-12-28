package com.futspring.backend.domain.pelada.dto;

import com.futspring.backend.domain.pelada.InterseasonPolicy;
import jakarta.validation.constraints.NotNull;

public record InterseasonPolicyDTO(
        @NotNull(message = "Escolha como classificar os jogos entre temporadas")
        InterseasonPolicy interseasonPolicy
) {}
