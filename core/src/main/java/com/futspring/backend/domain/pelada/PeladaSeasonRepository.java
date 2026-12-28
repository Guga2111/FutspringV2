package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.pelada.dto.LancesCoverDTO;
import com.futspring.backend.domain.pelada.dto.LancesEditionPageDTO;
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

    List<PeladaSeason> findByPeladaIdAndSummaryIsNotNullAndPublishedAtIsNull(Long peladaId);

    @Query("SELECT s.coverImage FROM PeladaSeason s WHERE s.pelada.id = :peladaId AND s.coverImage IS NOT NULL")
    List<String> findCoverImages(long peladaId);

    interface Edition {
        Long getPeladaId();
        Long getSeasonId();
        LocalDate getStartsOn();
        LocalDate getEndsBefore();
        Instant getPublishedAt();
        String getEditionTitle();
        String getCoverImage();
        int getCoverX();
        int getCoverY();
        int getCoverZoom();

        default LancesEditionPageDTO.Edition toDto() {
            return new LancesEditionPageDTO.Edition(getSeasonId(), getStartsOn(), getEndsBefore().minusDays(1),
                    getPublishedAt(), getEditionTitle(),
                    LancesCoverDTO.of(getCoverImage(), getCoverX(), getCoverY(), getCoverZoom()));
        }
    }

    String EDITION_FIELDS = """
        SELECT s.pelada.id AS peladaId, s.id AS seasonId, s.startsOn AS startsOn,
               s.endsBefore AS endsBefore, s.publishedAt AS publishedAt,
               s.editionTitle AS editionTitle, s.coverImage AS coverImage,
               s.coverX AS coverX, s.coverY AS coverY, s.coverZoom AS coverZoom
        """;

    @Query(EDITION_FIELDS + """
        FROM PeladaSeason s
        WHERE s.pelada.id = :peladaId AND s.summary IS NOT NULL
            AND (:includeDrafts = true OR s.publishedAt IS NOT NULL)
        ORDER BY s.startsOn DESC
        """)
    Slice<Edition> findLancesEditions(long peladaId, boolean includeDrafts, Pageable page);

    // Check membership and draft visibility in the same statement that selects the metadata.
    @Query(EDITION_FIELDS + """
        FROM PeladaSeason s
        JOIN s.pelada.members m ON m.id = :callerId
        LEFT JOIN s.pelada.admins a ON a.id = :callerId
        WHERE s.pelada.id IN :peladaIds AND s.summary IS NOT NULL
            AND (s.publishedAt IS NOT NULL OR a.id IS NOT NULL)
            AND NOT EXISTS (
                SELECT newer.id FROM PeladaSeason newer
                WHERE newer.pelada = s.pelada AND newer.startsOn > s.startsOn AND newer.summary IS NOT NULL
                    AND (newer.publishedAt IS NOT NULL OR a.id IS NOT NULL)
            )
        """)
    List<Edition> findLatestVisibleEditions(Collection<Long> peladaIds, long callerId);

    String NO_LIVE_SESSIONS = """
        NOT EXISTS (
            SELECT 1 FROM Daily d
            WHERE d.pelada = s.pelada AND d.seasonId = s.id AND d.status = IN_COURSE
        )
        """;

    // Conservative bounds for all time zones. The worker rechecks in the pelada's own zone under lock.
    @Query("""
        SELECT DISTINCT s.pelada.id FROM PeladaSeason s
        WHERE s.pelada.id > :afterId AND (
            (s.endsBefore <= :latestLocalDay AND (
                s.closedAt IS NULL OR (s.summary IS NULL AND
                """ + NO_LIVE_SESSIONS + """
                )
            ))
            OR (s.summary IS NOT NULL AND s.publishedAt IS NULL AND s.pelada.lancesAutoPublish)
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

    List<PeladaSeason> findByPeladaIdAndClosedAtIsNullAndEndsBeforeLessThanEqual(Long peladaId, LocalDate today);

    @Query("""
        SELECT s FROM PeladaSeason s
        WHERE s.pelada.id = :peladaId AND s.endsBefore <= :today AND s.summary IS NULL
            AND
        """ + NO_LIVE_SESSIONS + " ORDER BY s.startsOn")
    List<PeladaSeason> findSeasonsReadyForSummary(Long peladaId, LocalDate today);
}
