package com.futspring.backend.domain.pelada;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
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

    Optional<PeladaSeason> findByIdAndPeladaId(Long id, Long peladaId);

    Slice<PeladaSeason> findByPeladaIdAndStartsOnLessThanEqualOrderByStartsOnDesc(
            Long peladaId, LocalDate today, Pageable pageable);

    @Modifying
    @Query("""
        UPDATE Daily d SET
            d.seasonId = CASE WHEN d.dailyDate < :endsBefore THEN :successorId ELSE null END,
            d.preseasonAfterId = CASE WHEN d.dailyDate < :endsBefore THEN null ELSE :successorId END
        WHERE d.pelada.id = :peladaId AND d.preseasonAfterId = :previousId
        """)
    void advancePreseason(Long peladaId, Long previousId, Long successorId, LocalDate endsBefore);

    interface PendingTransition {
        Long getPreviousId();
        Long getSuccessorId();
        LocalDate getEndsBefore();
    }

    @Query("""
        SELECT p.id AS previousId, s.id AS successorId, s.endsBefore AS endsBefore
        FROM PeladaSeason p, PeladaSeason s
        WHERE p.pelada.id = :peladaId AND s.pelada = p.pelada
            AND s.startsOn > p.startsOn AND s.startsOn <= :today
            AND EXISTS (SELECT 1 FROM Daily d WHERE d.pelada = p.pelada AND d.preseasonAfterId = p.id)
            AND NOT EXISTS (
                SELECT 1 FROM PeladaSeason betweenPeriods
                WHERE betweenPeriods.pelada = p.pelada
                    AND betweenPeriods.startsOn > p.startsOn AND betweenPeriods.startsOn < s.startsOn
            )
        """)
    List<PendingTransition> findStartedPendingTransitions(Long peladaId, LocalDate today);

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
            OR (
                EXISTS (SELECT 1 FROM Daily d WHERE d.pelada = s.pelada AND d.preseasonAfterId = s.id)
                AND EXISTS (
                    SELECT 1 FROM PeladaSeason successor
                    WHERE successor.pelada = s.pelada
                        AND successor.startsOn > s.startsOn AND successor.startsOn <= :latestLocalDay
                )
            )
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
