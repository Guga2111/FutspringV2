package com.futspring.backend.domain.daily.attendance;

import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.attendance.DailyAttendance;
import com.futspring.backend.domain.daily.attendance.DailyAttendanceId;
import com.futspring.backend.domain.daily.DailyStatus;
import com.futspring.backend.domain.user.User;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DailyAttendanceRepository extends JpaRepository<DailyAttendance, DailyAttendanceId> {

    boolean existsByDailyAndUser(Daily daily, User user);

    long countByDaily(Daily daily);

    List<DailyAttendance> findByDailyInAndUserIn(Collection<Daily> dailies, Collection<User> users);

    // The session's confirmed players with their users, in confirmation order
    @Query("SELECT a FROM DailyAttendance a JOIN FETCH a.user u WHERE a.daily = :daily ORDER BY a.confirmedAt, u.id")
    List<DailyAttendance> findByDailyWithUser(@Param("daily") Daily daily);

    /** The session's confirmed players, in confirmation order. */
    default List<User> findUsersByDaily(Daily daily) {
        return findByDailyWithUser(daily).stream().map(DailyAttendance::getUser).toList();
    }

    // Confirmed diaristas (no mensalista row in the session's pelada), last confirmed first; ties by highest user id
    @Query("""
        SELECT a FROM DailyAttendance a JOIN FETCH a.user u
        WHERE a.daily = :daily AND NOT EXISTS (
            SELECT 1 FROM PeladaMensalista m WHERE m.pelada = a.daily.pelada AND m.user = a.user)
        ORDER BY a.confirmedAt DESC, u.id DESC
        """)
    List<DailyAttendance> findDiaristasLastConfirmedFirst(@Param("daily") Daily daily, Limit limit);

    /** The diarista a mensalista bumps from a full session: the one confirmed last. */
    default Optional<DailyAttendance> findBumpVictim(Daily daily) {
        return findDiaristasLastConfirmedFirst(daily, Limit.of(1)).stream().findFirst();
    }

    // [dailyId, confirmedPlayerCount] in one query (dailies without attendance are missing)
    @Query("SELECT a.daily.id, COUNT(a) FROM DailyAttendance a WHERE a.daily.id IN :ids GROUP BY a.daily.id")
    List<Object[]> countConfirmedByIds(@Param("ids") Collection<Long> ids);

    // [dailyId, userId, username, image] for the first three confirmations of each requested session.
    @Query(nativeQuery = true, value = """
        SELECT preview.daily_id, u.id, u.username, u.image
        FROM (
            SELECT daily_id, user_id, ROW_NUMBER() OVER (PARTITION BY daily_id ORDER BY confirmed_at, user_id) AS position
            FROM daily_confirmed_players WHERE daily_id IN :ids
        ) preview
        JOIN users u ON u.id = preview.user_id
        WHERE preview.position <= 3
        ORDER BY preview.daily_id, preview.position
        """)
    List<Object[]> findConfirmedPreviews(@Param("ids") Collection<Long> ids);

    // Ids (among `ids`) of the dailies the user confirmed attendance in
    @Query("SELECT a.daily.id FROM DailyAttendance a WHERE a.daily.id IN :ids AND a.user.id = :userId")
    List<Long> findConfirmedDailyIds(@Param("ids") Collection<Long> ids, @Param("userId") Long userId);

    @Modifying
    @Query("DELETE FROM DailyAttendance a WHERE a.daily = :daily AND a.user = :user")
    int deleteByDailyAndUser(@Param("daily") Daily daily, @Param("user") User user);

    /**
     * Removes the session's attendance through the persistence context (never a bulk delete: rows still managed
     * in the transaction would keep the daily from being deleted).
     */
    default void deleteAllOfDaily(Daily daily) {
        deleteAll(findByDailyWithUser(daily));
        flush();
    }

    // Account deletion: the user's attendance in every session that hasn't started (statuses: not locked)
    @Modifying
    @Query("""
        DELETE FROM DailyAttendance a
        WHERE a.user = :user AND a.daily.id IN (SELECT d.id FROM Daily d WHERE d.status IN :statuses)
        """)
    void deleteByUserInDailiesWithStatus(@Param("user") User user,
                                         @Param("statuses") Collection<DailyStatus> statuses);

    // Account export: every confirmation of the user, with its session and pelada, newest session first
    @Query("""
        SELECT a FROM DailyAttendance a JOIN FETCH a.daily d JOIN FETCH d.pelada
        WHERE a.user.id = :userId ORDER BY d.dailyDate DESC, d.id DESC
        """)
    List<DailyAttendance> findByUserIdWithDaily(@Param("userId") Long userId);
}
