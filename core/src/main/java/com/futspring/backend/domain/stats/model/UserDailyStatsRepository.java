package com.futspring.backend.domain.stats.model;

import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.user.User;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface UserDailyStatsRepository extends JpaRepository<UserDailyStats, Long> {

    List<UserDailyStats> findByDaily(Daily daily);

    @Query("""
        SELECT uds FROM UserDailyStats uds JOIN FETCH uds.daily d
        WHERE uds.user = :user AND d.status = :status
        ORDER BY d.dailyDate DESC, d.dailyTime DESC, d.id DESC
        """)
    List<UserDailyStats> findRecentByUser(@Param("user") User user, @Param("status") DailyStatus status,
                                         Pageable pageable);

    @Query("""
        SELECT uds FROM UserDailyStats uds JOIN FETCH uds.daily d JOIN FETCH d.pelada p
        WHERE uds.user = :user AND d.status = :status AND :user MEMBER OF p.members
        ORDER BY d.dailyDate DESC, d.dailyTime DESC, d.id DESC
        """)
    List<UserDailyStats> findRecentByMember(@Param("user") User user, @Param("status") DailyStatus status,
                                           Pageable pageable);

    // Profile history and timeline, with daily and pelada fetched to avoid N+1.
    // The *InPeladas variants restrict the rows to the peladas a non-owner viewer shares with the player.
    @Query("""
        SELECT uds FROM UserDailyStats uds
        JOIN FETCH uds.daily d JOIN FETCH d.pelada
        WHERE uds.user = :user
        ORDER BY d.dailyDate DESC, d.id DESC
        """)
    List<UserDailyStats> findHistoryByUser(@Param("user") User user);

    @Query("""
        SELECT uds FROM UserDailyStats uds
        JOIN FETCH uds.daily d JOIN FETCH d.pelada p
        WHERE uds.user = :user AND p.id IN :peladaIds
        ORDER BY d.dailyDate DESC, d.id DESC
        """)
    List<UserDailyStats> findHistoryByUserInPeladas(@Param("user") User user, @Param("peladaIds") Collection<Long> peladaIds);

    @Query("""
        SELECT uds FROM UserDailyStats uds
        JOIN FETCH uds.daily d
        WHERE uds.user = :user AND d.dailyDate >= :from AND d.dailyDate <= :to
        ORDER BY d.dailyDate ASC
        """)
    List<UserDailyStats> findByUserAndDateRange(@Param("user") User user, @Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
        SELECT uds FROM UserDailyStats uds
        JOIN FETCH uds.daily d
        WHERE uds.user = :user AND d.dailyDate >= :from AND d.dailyDate <= :to AND d.pelada.id IN :peladaIds
        ORDER BY d.dailyDate ASC
        """)
    List<UserDailyStats> findByUserAndDateRangeInPeladas(@Param("user") User user, @Param("from") LocalDate from,
                                                         @Param("to") LocalDate to, @Param("peladaIds") Collection<Long> peladaIds);

    @Query("SELECT uds FROM UserDailyStats uds JOIN FETCH uds.user WHERE uds.daily = :daily")
    List<UserDailyStats> findByDailyWithUser(@Param("daily") Daily daily);

    @Query("SELECT COALESCE(SUM(uds.wins), 0) FROM UserDailyStats uds WHERE uds.user = :user AND uds.daily.pelada = :pelada")
    int sumMatchWinsByUserAndPelada(@Param("user") User user, @Param("pelada") Pelada pelada);

    // Batch aggregate for Ranking rebuild (pelada-scoped)
    @Query("""
        SELECT uds.user.id,
               COALESCE(SUM(uds.goals), 0),
               COALESCE(SUM(uds.assists), 0),
               COALESCE(SUM(uds.matchesPlayed), 0),
               SUM(CASE WHEN uds.wonSession = true THEN 1 ELSE 0 END)
        FROM UserDailyStats uds
        WHERE uds.user IN :users AND uds.daily.pelada = :pelada
        GROUP BY uds.user.id
        """)
    List<Object[]> aggregateRankingByUsersAndPelada(@Param("users") Collection<User> users, @Param("pelada") Pelada pelada);

    interface SeasonTotals {
        Long getUserId();
        long getGoals();
        long getAssists();
        long getMatchesPlayed();
        long getSessionWins();
        long getMatchWins();
        String getUsername();
        String getUserImage();
        long getSessions();
    }

    @Query("""
        SELECT u.id AS userId, u.username AS username, u.image AS userImage,
               SUM(uds.goals) AS goals, SUM(uds.assists) AS assists,
               SUM(uds.matchesPlayed) AS matchesPlayed, SUM(uds.wins) AS matchWins,
               SUM(CASE WHEN uds.matchesPlayed > 0 THEN 1 ELSE 0 END) AS sessions,
               SUM(CASE WHEN uds.wonSession = true THEN 1 ELSE 0 END) AS sessionWins
        FROM UserDailyStats uds JOIN uds.user u JOIN uds.daily d
        WHERE d.pelada.id = :peladaId AND d.status = FINISHED
          AND (:seasonId = 0 OR d.seasonId = :seasonId) AND (:userId IS NULL OR u.id = :userId)
        GROUP BY u.id, u.username, u.image
        """)
    List<SeasonTotals> aggregateSeason(Long peladaId, Long seasonId, Long userId);

    interface MonthlyPlayers {
        int getCalendarYear();
        int getCalendarMonth();
        long getPlayers();
    }

    @Query("""
        SELECT year(d.dailyDate) AS calendarYear, month(d.dailyDate) AS calendarMonth,
               COUNT(DISTINCT uds.user.id) AS players
        FROM UserDailyStats uds JOIN uds.daily d
        WHERE d.pelada.id = :peladaId AND d.status = FINISHED AND d.seasonId = :seasonId
            AND uds.matchesPlayed > 0
        GROUP BY year(d.dailyDate), month(d.dailyDate)
        ORDER BY year(d.dailyDate), month(d.dailyDate)
        """)
    List<MonthlyPlayers> countSeasonPlayersByMonth(Long peladaId, Long seasonId);

    // Batch aggregate for Stats rebuild (global)
    @Query("""
        SELECT uds.user.id,
               COALESCE(SUM(uds.goals), 0),
               COALESCE(SUM(uds.assists), 0),
               COALESCE(SUM(uds.matchesPlayed), 0),
               COALESCE(SUM(uds.wins), 0),
               COUNT(uds),
               SUM(CASE WHEN uds.wonSession = true THEN 1 ELSE 0 END)
        FROM UserDailyStats uds
        WHERE uds.user IN :users
        GROUP BY uds.user.id
        """)
    List<Object[]> aggregateStatsByUsers(@Param("users") Collection<User> users);

    // Per-session history of one player in one pelada (newest first), daily fetched to avoid N+1.
    // Pageable limits the rows (PageRequest.of(0, n) = last n sessions; Pageable.unpaged() = all)
    @Query("""
        SELECT uds FROM UserDailyStats uds
        JOIN FETCH uds.daily d
        WHERE uds.user.id = :userId AND d.pelada.id = :peladaId
        ORDER BY d.dailyDate DESC, d.id DESC
        """)
    List<UserDailyStats> findHistoryByUserAndPelada(@Param("userId") Long userId, @Param("peladaId") Long peladaId, Pageable pageable);

    @Query("SELECT COUNT(uds) FROM UserDailyStats uds WHERE uds.user.id = :userId AND uds.daily.pelada.id = :peladaId")
    long countHistoryByUserAndPelada(@Param("userId") Long userId, @Param("peladaId") Long peladaId);

    String SCOPED_HISTORY = """
        WHERE uds.user.id = :userId AND d.pelada.id = :peladaId AND d.status = FINISHED
          AND (:seasonId = 0 OR d.seasonId = :seasonId)
        """;

    @Query("SELECT uds FROM UserDailyStats uds JOIN FETCH uds.daily d " + SCOPED_HISTORY
            + " ORDER BY d.dailyDate DESC, d.id DESC")
    List<UserDailyStats> findScopedHistory(Long userId, Long peladaId, Long seasonId, Pageable pageable);

    @Query("SELECT COUNT(uds) FROM UserDailyStats uds JOIN uds.daily d " + SCOPED_HISTORY)
    long countScopedHistory(Long userId, Long peladaId, Long seasonId);

    @Query("""
        SELECT uds.user.id, COUNT(uds) FROM UserDailyStats uds JOIN uds.daily d
        WHERE d.pelada.id = :peladaId AND d.status = FINISHED AND (:seasonId = 0 OR d.seasonId = :seasonId)
        GROUP BY uds.user.id
        """)
    List<Object[]> countScopedAttendance(Long peladaId, Long seasonId);

    // [userId, sessionsAttended] over the pelada's sessions with `status` dated in [from, to], one grouped query
    @Query("""
        SELECT uds.user.id, COUNT(uds) FROM UserDailyStats uds
        WHERE uds.daily.pelada.id = :peladaId AND uds.daily.status = :status
          AND uds.daily.dailyDate BETWEEN :from AND :to
        GROUP BY uds.user.id
        """)
    List<Object[]> countAttendanceByUser(@Param("peladaId") Long peladaId, @Param("status") DailyStatus status,
                                         @Param("from") LocalDate from, @Param("to") LocalDate to);

    // The caller's result in each listed session: [dailyId, wonSession]; sessions they didn't play have no row
    @Query("""
        SELECT uds.daily.id, uds.wonSession FROM UserDailyStats uds
        WHERE uds.user.id = :userId AND uds.daily.id IN :dailyIds
        """)
    List<Object[]> findWonSessionByUserAndDailyIds(@Param("userId") Long userId, @Param("dailyIds") Collection<Long> dailyIds);
}
