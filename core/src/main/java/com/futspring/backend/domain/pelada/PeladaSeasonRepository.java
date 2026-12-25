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
    Optional<PeladaSeason> findFirstByPeladaIdAndStartsOnLessThanEqualOrderByStartsOnDesc(Long peladaId, LocalDate date);

    @Modifying
    @Query("""
        UPDATE Daily d SET d.seasonId = :successorId, d.preseasonAfterId = null
        WHERE d.pelada.id = :peladaId AND d.preseasonAfterId = :previousId
        """)
    void linkPreseason(Long peladaId, Long previousId, Long successorId);

    Optional<PeladaSeason> findByPeladaIdAndFirstSeasonTrue(Long peladaId);

    Optional<PeladaSeason> findFirstByPeladaIdAndStartsOnAfterOrderByStartsOn(Long peladaId, LocalDate startsOn);

    boolean existsByPeladaIdAndStartsOnAfterAndConfirmedRenewalTrue(Long peladaId, LocalDate startsOn);

    @Query("""
        SELECT s FROM PeladaSeason s
        WHERE s.pelada.id IN :ids AND (
            (s.startsOn <= :today AND NOT EXISTS (
                SELECT 1 FROM PeladaSeason later
                WHERE later.pelada = s.pelada AND later.startsOn > s.startsOn AND later.startsOn <= :today
            )) OR (s.startsOn > :today AND NOT EXISTS (
                SELECT 1 FROM PeladaSeason earlier
                WHERE earlier.pelada = s.pelada AND earlier.startsOn < s.startsOn AND earlier.startsOn > :today
            ))
        )
        ORDER BY s.startsOn
        """)
    List<PeladaSeason> findPeriodsAround(Collection<Long> ids, LocalDate today);

    @Query("""
        SELECT COUNT(d) > 0 FROM Daily d, PeladaSeason s
        WHERE s.pelada.id = :peladaId AND s.id = :seasonId AND d.pelada = s.pelada AND d.seasonId = s.id
            AND d.dailyDate >= s.startsOn AND d.dailyDate < s.endsBefore
            AND (d.dailyDate < :startsOn OR d.dailyDate > :endsOn)
        """)
    boolean excludesInPeriodSessions(Long peladaId, Long seasonId, LocalDate startsOn, LocalDate endsOn);

    // Conservative bounds for all time zones. The worker rechecks in the pelada's own zone under lock.
    @Query("""
        SELECT DISTINCT s.pelada.id FROM PeladaSeason s
        WHERE s.pelada.id > :afterId AND (
            (s.closedAt IS NULL AND s.endsBefore <= :latestLocalDay)
            OR (s.endsBefore <= :latestNewYear AND NOT EXISTS (
                SELECT 1 FROM PeladaSeason later
                WHERE later.pelada = s.pelada AND later.startsOn > s.startsOn
                    AND (later.startsOn <= :earliestLocalDay OR later.confirmedRenewal)
            ))
        )
        ORDER BY s.pelada.id
        """)
    List<Long> findDuePeladaIds(long afterId, LocalDate earliestLocalDay, LocalDate latestLocalDay,
                               LocalDate latestNewYear, Pageable page);

    @Modifying
    @Query("""
        UPDATE PeladaSeason s SET s.closedAt = :now
        WHERE s.pelada.id = :peladaId AND s.closedAt IS NULL AND s.endsBefore <= :today
        """)
    int closeEndedPeriods(Long peladaId, LocalDate today, Instant now);
}
