package com.futspring.backend.domain.daily;

import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.pelada.Pelada;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DailyRepository extends JpaRepository<Daily, Long> {

    boolean existsByChampionImageAndPelada_Members_Id(String image, Long userId);

    @Query("""
        SELECT d.championImage FROM Daily d
        WHERE d.id = :dailyId AND d.pelada.id = :peladaId AND d.status = FINISHED
        """)
    Optional<String> findGalleryImage(long peladaId, long dailyId);

    @Query("""
        SELECT d.championImage FROM Daily d
        WHERE d.pelada.id = :peladaId AND d.status = FINISHED AND d.championImage IN :images
        """)
    List<String> findAvailableGalleryImages(long peladaId, Collection<String> images);

    // Row lock on the session: confirmations of the same session wait for each other (capacity count and
    // bump victim never race), other sessions don't block. Held until the transaction commits
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Daily d WHERE d.id = :id")
    Optional<Daily> findByIdForUpdate(@Param("id") Long id);

    boolean existsByPeladaAndDailyDate(Pelada pelada, LocalDate date);

    List<Daily> findByPeladaOrderByDailyDateDesc(Pelada pelada);

    List<Daily> findByPelada(Pelada pelada);

    List<Daily> findByPeladaAndStatusIn(Pelada pelada, Collection<DailyStatus> statuses);

    // Sessions of the pelada with `status` dated in [from, to] (attendance ranking denominator)
    @Query("SELECT COUNT(d) FROM Daily d WHERE d.pelada.id = :peladaId AND d.status = :status AND d.dailyDate BETWEEN :from AND :to")
    long countByPeladaAndStatusInRange(@Param("peladaId") Long peladaId, @Param("status") DailyStatus status,
                                       @Param("from") LocalDate from, @Param("to") LocalDate to);

    interface AttendancePeriod {
        long getTotal();
        LocalDate getFirstDate();
        LocalDate getLastDate();
    }

    @Query("""
        SELECT COUNT(d) AS total, MIN(d.dailyDate) AS firstDate, MAX(d.dailyDate) AS lastDate
        FROM Daily d
        WHERE d.pelada.id = :peladaId AND d.status = FINISHED AND (:seasonId = 0 OR d.seasonId = :seasonId)
        """)
    AttendancePeriod summarizeAttendance(Long peladaId, Long seasonId);

    interface MonthlyResults {
        int getCalendarYear();
        int getCalendarMonth();
        long getSessions();
        long getMatches();
        long getGoals();
    }

    @Query("""
        SELECT year(d.dailyDate) AS calendarYear, month(d.dailyDate) AS calendarMonth,
               COUNT(DISTINCT d.id) AS sessions, COUNT(m.id) AS matches,
               COALESCE(SUM(m.team1Score), 0) + COALESCE(SUM(m.team2Score), 0) AS goals
        FROM Daily d LEFT JOIN Match m ON m.daily = d AND m.team1Score IS NOT NULL AND m.team2Score IS NOT NULL
        WHERE d.pelada.id = :peladaId AND d.status = FINISHED AND d.seasonId = :seasonId
        GROUP BY year(d.dailyDate), month(d.dailyDate)
        ORDER BY year(d.dailyDate), month(d.dailyDate)
        """)
    List<MonthlyResults> summarizeSeasonByMonth(Long peladaId, Long seasonId);

    // Sessions in one of `statuses` dated in [from, to], with their pelada (the scheduled notifications' candidates)
    @Query("""
        SELECT d FROM Daily d JOIN FETCH d.pelada
        WHERE d.status IN :statuses AND d.dailyDate BETWEEN :from AND :to
        """)
    List<Daily> findWithPeladaByStatusInAndDateBetween(@Param("statuses") Collection<DailyStatus> statuses,
                                                       @Param("from") LocalDate from, @Param("to") LocalDate to);

    // The next session (earliest date from `from` on, in one of `statuses`) of every pelada, in one query
    @Query("""
        SELECT d FROM Daily d
        WHERE d.pelada.id IN :peladaIds AND d.status IN :statuses AND d.dailyDate >= :from
          AND d.dailyDate = (
            SELECT MIN(d2.dailyDate) FROM Daily d2
            WHERE d2.pelada = d.pelada AND d2.status IN :statuses AND d2.dailyDate >= :from)
        """)
    List<Daily> findNextDailies(@Param("peladaIds") Collection<Long> peladaIds,
                                @Param("statuses") Collection<DailyStatus> statuses,
                                @Param("from") LocalDate from);

    // [peladaId, date of the last finished session] of the peladas that have one, in one query (platform admin)
    @Query("""
        SELECT d.pelada.id, MAX(d.dailyDate) FROM Daily d
        WHERE d.pelada.id IN :peladaIds AND d.status = com.futspring.backend.domain.daily.DailyStatus.FINISHED
        GROUP BY d.pelada.id
        """)
    List<Object[]> findLastFinishedDates(@Param("peladaIds") Collection<Long> peladaIds);
}
