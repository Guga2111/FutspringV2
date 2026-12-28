package com.futspring.backend.domain.notification;

import com.futspring.backend.domain.daily.attendance.AttendanceChangedByAdminEvent;
import com.futspring.backend.domain.daily.DailyCanceledEvent;
import com.futspring.backend.domain.daily.DailyCreatedEvent;
import com.futspring.backend.domain.daily.results.DailyFinalizedEvent;
import com.futspring.backend.domain.daily.attendance.DiaristaBumpedEvent;
import com.futspring.backend.domain.daily.TeamsSortedEvent;
import com.futspring.backend.domain.daily.Daily;
import com.futspring.backend.domain.daily.attendance.DailyAttendanceBumpRepository;
import com.futspring.backend.domain.daily.attendance.DailyAttendanceRepository;
import com.futspring.backend.domain.pelada.member.AdminsChangedEvent;
import com.futspring.backend.domain.pelada.invitation.InvitationCreatedEvent;
import com.futspring.backend.domain.pelada.invitation.MemberJoinedEvent;
import com.futspring.backend.domain.pelada.member.MembersRemovedEvent;
import com.futspring.backend.domain.pelada.member.MensalistasChangedEvent;
import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.domain.pelada.summary.LancesPublishedEvent;
import com.futspring.backend.domain.pelada.member.PeladaTransferredEvent;
import com.futspring.backend.domain.subscription.checkout.PixClaimedEvent;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import static com.futspring.backend.domain.notification.NotificationType.*;

/**
 * Turns domain events into notifications. The listeners are synchronous, so they run inside the publisher's
 * transaction: a rollback leaves no notification. The delivery (push, e-mail) is registered for after the commit.
 * The actor is never notified of their own action.
 */
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final DailyAttendanceRepository attendanceRepository;
    private final DailyAttendanceBumpRepository bumpRepository;
    private final UserRepository userRepository;
    private final NotificationDelivery delivery;
    private final Clock clock;

    @EventListener
    public void onDiaristaBumped(DiaristaBumpedEvent event) {
        // Saved in this transaction, so it comes from the persistence context
        bumpRepository.findById(event.bumpId()).ifPresent(bump -> create(DIARISTA_BUMPED, List.of(bump.getUser()),
                bump.getBumpedBy(), bump.getDaily()));
    }

    @EventListener
    public void onDailyCanceled(DailyCanceledEvent event) {
        create(SESSION_CANCELED, attendanceRepository.findUsersByDaily(event.daily()), event.actor(), event.daily());
    }

    @EventListener
    public void onAttendanceChangedByAdmin(AttendanceChangedByAdminEvent event) {
        create(event.confirmed() ? ATTENDANCE_CONFIRMED_BY_ADMIN : ATTENDANCE_REMOVED_BY_ADMIN, event.players(),
                event.actor(), event.daily());
    }

    @EventListener
    public void onDailyCreated(DailyCreatedEvent event) {
        create(SESSION_CREATED, event.daily().getPelada().getMembers(), event.actor(), event.daily());
    }

    @EventListener
    public void onTeamsSorted(TeamsSortedEvent event) {
        collapse(TEAMS_SORTED, event.players(), event.actor(), event.daily());
    }

    @EventListener
    public void onDailyFinalized(DailyFinalizedEvent event) {
        collapse(SESSION_FINISHED, event.players(), event.actor(), event.daily());
        if (!event.firstFinalize()) {
            return;
        }
        // System event: the admin who finalized also hears about their own award
        Map<NotificationAward, List<User>> winners = Map.of(
                NotificationAward.PUSKAS, event.puskasWinners(),
                NotificationAward.WILTBALL, event.wiltballWinners(),
                NotificationAward.ARTILHEIRO, event.artilheiroWinners(),
                NotificationAward.GARCOM, event.garcomWinners());
        List<Notification> awards = new ArrayList<>();
        Instant now = Instant.now(clock);
        for (NotificationAward award : NotificationAward.values()) {
            for (User winner : new LinkedHashSet<>(winners.get(award))) {
                Notification n = build(AWARD_WON, winner, null, event.daily().getPelada(), event.daily(), now);
                n.setAward(award);
                awards.add(n);
            }
        }
        save(awards);
    }

    @EventListener
    public void onLancesPublished(LancesPublishedEvent event) {
        save(event.pelada().getMembers().stream()
                .filter(member -> member.getDeletedAt() == null)
                .map(member -> {
                    Notification notice = build(LANCES_PUBLISHED, member, null, event.pelada(), null, event.publishedAt());
                    notice.setSeasonId(event.seasonId());
                    return notice;
                })
                .toList());
    }

    @EventListener
    public void onInvitationCreated(InvitationCreatedEvent event) {
        var i = event.invitation();
        Notification n = build(PELADA_INVITATION, i.getRecipient(), i.getSender(), i.getPelada(), null, clock.instant());
        n.setInvitationId(i.getId());
        save(List.of(n));
    }

    @EventListener
    public void onMemberJoined(MemberJoinedEvent event) {
        create(MEMBER_JOINED, event.pelada().getAdmins(), event.user(), event.pelada());
    }

    @EventListener
    public void onMembersRemoved(MembersRemovedEvent event) {
        create(REMOVED_FROM_PELADA, event.users(), event.actor(), event.pelada());
    }

    @EventListener
    public void onAdminsChanged(AdminsChangedEvent event) {
        create(event.granted() ? ADMIN_GRANTED : ADMIN_REVOKED, event.users(), event.actor(), event.pelada());
    }

    @EventListener
    public void onMensalistasChanged(MensalistasChangedEvent event) {
        create(event.granted() ? MENSALISTA_GRANTED : MENSALISTA_REVOKED, event.users(), event.actor(), event.pelada());
    }

    @EventListener
    public void onPeladaTransferred(PeladaTransferredEvent event) {
        create(PELADA_TRANSFERRED, List.of(event.newCreator()), event.actor(), event.pelada());
    }

    @EventListener
    public void onPixClaimed(PixClaimedEvent event) {
        create(SUBSCRIPTION_PIX_CLAIMED, userRepository.findByPlatformAdminTrueAndDeletedAtIsNull(), event.actor(),
                event.pelada());
    }

    /**
     * Subscription notices (no actor) to the pelada's creator; {@code validUntil} is the validity the notice is about,
     * which SubscriptionNoticeJob also uses to send it once.
     */
    public void notifySubscription(NotificationType type, Pelada pelada, Instant validUntil) {
        Notification n = build(type, pelada.getCreator(), null, pelada, null, Instant.now(clock));
        n.setValidUntil(validUntil);
        save(List.of(n));
    }

    /** Scheduled events (no actor): the job has already picked the recipients who weren't notified yet. */
    public void notifyScheduled(NotificationType type, Daily daily, Collection<User> recipients) {
        create(type, recipients, null, daily);
    }

    private void create(NotificationType type, Collection<User> recipients, User actor, Daily daily) {
        create(type, recipients, actor, daily.getPelada(), daily);
    }

    private void create(NotificationType type, Collection<User> recipients, User actor, Pelada pelada) {
        create(type, recipients, actor, pelada, null);
    }

    private void create(NotificationType type, Collection<User> recipients, User actor, Pelada pelada, Daily daily) {
        Instant now = Instant.now(clock);
        save(recipientsWithoutActor(recipients, actor).stream()
                .map(recipient -> build(type, recipient, actor, pelada, daily, now))
                .toList());
    }

    /**
     * Repeatable events (re-sorting, re-finalizing): a recipient who still has an unread notification of this type
     * for the session gets it back at the top instead of a second one.
     */
    private void collapse(NotificationType type, Collection<User> recipients, User actor, Daily daily) {
        Set<User> targets = recipientsWithoutActor(recipients, actor);
        if (targets.isEmpty()) {
            return;
        }
        Instant now = Instant.now(clock);
        List<Notification> existing = notificationRepository.findUnread(type, daily, targets);
        Set<User> covered = existing.stream().map(Notification::getRecipient).collect(Collectors.toSet());
        existing.forEach(n -> {
            n.setCreatedAt(now);
            n.setActor(actor);
        });
        List<Notification> fresh = targets.stream()
                .filter(t -> !covered.contains(t))
                .map(t -> build(type, t, actor, daily.getPelada(), daily, now))
                .toList();
        List<Notification> all = new ArrayList<>(existing);
        all.addAll(notificationRepository.saveAll(fresh));
        afterCommit(all);
    }

    private static Set<User> recipientsWithoutActor(Collection<User> recipients, User actor) {
        return recipients.stream()
                .filter(Objects::nonNull)
                .filter(r -> !r.equals(actor))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private static Notification build(NotificationType type, User recipient, User actor, Pelada pelada, Daily daily,
                                      Instant now) {
        return Notification.builder()
                .recipient(recipient)
                .type(type)
                .actor(actor)
                .pelada(pelada)
                .daily(daily)
                .createdAt(now)
                .build();
    }

    private void save(List<Notification> notifications) {
        if (notifications.isEmpty()) {
            return;
        }
        afterCommit(notificationRepository.saveAll(notifications));
    }

    // Same pattern as FileUploadService: the delivery only runs once the rows are committed
    private void afterCommit(List<Notification> notifications) {
        if (notifications.isEmpty() || !TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        List<Long> ids = notifications.stream().map(Notification::getId).toList();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                delivery.deliver(ids);
            }
        });
    }
}
