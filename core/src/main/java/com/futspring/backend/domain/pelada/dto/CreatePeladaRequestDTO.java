package com.futspring.backend.domain.pelada.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Builder;
import tools.jackson.databind.annotation.JsonDeserialize;
import tools.jackson.databind.annotation.JsonPOJOBuilder;

@Builder
@JsonDeserialize(builder = CreatePeladaRequestDTO.CreatePeladaRequestDTOBuilder.class)
public record CreatePeladaRequestDTO(
        @NotBlank(message = "O nome é obrigatório")
        @Size(max = 100, message = "Máximo de 100 caracteres")
        String name,

        @NotBlank(message = "O dia da semana é obrigatório")
        @Pattern(regexp = DayOfWeekPattern.REGEX, message = DayOfWeekPattern.MESSAGE)
        String dayOfWeek,

        @NotBlank(message = "O horário é obrigatório")
        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d(:[0-5]\\d)?$", message = "Horário inválido (HH:mm)")
        String timeOfDay,

        @NotNull(message = "A duração é obrigatória")
        @Positive(message = "A duração deve ser maior que zero")
        Float duration,

        @Size(max = 255, message = "Máximo de 255 caracteres")
        String address,

        @Size(max = 255, message = "Máximo de 255 caracteres")
        String reference,

        boolean autoCreateDailyEnabled,

        @Min(value = 2, message = "Mínimo de 2 times")
        @Max(value = 10, message = "Máximo de 10 times")
        int numberOfTeams,

        @Min(value = 2, message = "Mínimo de 2 jogadores por time")
        @Max(value = 20, message = "Máximo de 20 jogadores por time")
        int playersPerTeam,

        // IANA zone (America/Sao_Paulo); missing → America/Sao_Paulo, unknown → 400
        @Size(max = 64, message = "Máximo de 64 caracteres")
        String timeZone,

        @Min(value = 0, message = "O limite de mensalistas não pode ser negativo")
        int maxMensalistas,

        @Pattern(regexp = UpdateFirstSeasonRequestDTO.DATE_FORMAT, message = UpdateFirstSeasonRequestDTO.INVALID_DATE)
        String firstSeasonEndsOn) {

    // Jackson uses the builder so omitted settings keep their defaults. Explicit values, including zero,
    // still reach Bean Validation unchanged. The canonical constructor remains available to Java callers.
    @JsonPOJOBuilder(withPrefix = "")
    public static class CreatePeladaRequestDTOBuilder {
        private int numberOfTeams = 2;
        private int playersPerTeam = 5;
    }
}
