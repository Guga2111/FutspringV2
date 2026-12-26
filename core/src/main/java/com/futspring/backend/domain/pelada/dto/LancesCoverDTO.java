package com.futspring.backend.domain.pelada.dto;

public record LancesCoverDTO(String image, int x, int y, int zoom) {
    public static LancesCoverDTO of(String image, int x, int y, int zoom) {
        return image == null ? null : new LancesCoverDTO(image, x, y, zoom);
    }
}
