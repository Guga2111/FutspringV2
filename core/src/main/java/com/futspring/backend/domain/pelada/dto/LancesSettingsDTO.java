package com.futspring.backend.domain.pelada.dto;

import jakarta.validation.constraints.NotNull;

public record LancesSettingsDTO(
        @NotNull(message = "Informe se a publicação é automática") Boolean autoPublish,
        @NotNull(message = "Informe se os membros serão avisados") Boolean notifyMembers) {
}
