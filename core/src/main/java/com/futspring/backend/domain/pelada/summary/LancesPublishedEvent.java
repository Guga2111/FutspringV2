package com.futspring.backend.domain.pelada.summary;

import com.futspring.backend.domain.pelada.Pelada;

import java.time.Instant;

public record LancesPublishedEvent(Pelada pelada, long seasonId, Instant publishedAt) {
}
