package com.futspring.backend.domain.pelada;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

interface PeladaSeasonRepository extends JpaRepository<PeladaSeason, Long> {
    Optional<PeladaSeason> findByPeladaIdAndFirstSeasonTrue(Long peladaId);

    Optional<PeladaSeason> findFirstByPeladaIdOrderByStartsOnDesc(Long peladaId);

    boolean existsByPeladaIdAndStartsOnAfter(Long peladaId, LocalDate startsOn);

    @Query("""
        SELECT s FROM PeladaSeason s
        WHERE s.pelada.id IN :ids AND (
            SELECT COUNT(later) FROM PeladaSeason later
            WHERE later.pelada = s.pelada AND later.startsOn > s.startsOn
        ) < 2
        ORDER BY s.startsOn DESC
        """)
    List<PeladaSeason> findLatestPeriods(Collection<Long> ids);

    // Conservative bounds for all time zones. The worker rechecks in the pelada's own zone under lock.
    @Query("""
        SELECT DISTINCT s.pelada.id FROM PeladaSeason s
        WHERE s.pelada.id > :afterId AND (
            (s.closedAt IS NULL AND s.endsBefore <= :latestLocalDay)
            OR (s.endsBefore <= :latestNewYear AND NOT EXISTS (
                SELECT 1 FROM PeladaSeason later WHERE later.pelada = s.pelada AND later.startsOn > s.startsOn
            ))
        )
        ORDER BY s.pelada.id
        """)
    List<Long> findDuePeladaIds(long afterId, LocalDate latestLocalDay, LocalDate latestNewYear, Pageable page);

    @Modifying
    @Query("""
        UPDATE PeladaSeason s SET s.closedAt = :now
        WHERE s.pelada.id = :peladaId AND s.closedAt IS NULL AND s.endsBefore <= :today
        """)
    int closeEndedPeriods(Long peladaId, LocalDate today, Instant now);
}
