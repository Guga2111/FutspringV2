package com.futspring.backend.domain.pelada.dto;

import java.time.LocalDate;

public record PeladaFirstSeasonDTO(LocalDate startsOn, LocalDate endsOn, boolean editable) {
}
