package com.futspring.backend.domain.pelada;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

interface PeladaSeasonRepository extends JpaRepository<PeladaSeason, Long> {
    Optional<PeladaSeason> findByPeladaIdAndFirstSeasonTrue(Long peladaId);
}
