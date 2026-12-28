package com.futspring.backend.domain.pelada.dto;

/** A pelada's id and name, read without loading the entity. */
public record PeladaRef(Long id, String name) {
}
