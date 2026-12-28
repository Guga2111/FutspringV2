package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.notification.NotificationRepository;
import org.springframework.context.ApplicationEventPublisher;
import com.futspring.backend.domain.chat.MessageRepository;
import com.futspring.backend.domain.daily.DailyService;
import com.futspring.backend.domain.daily.attendance.DailyAttendanceBumpRepository;
import com.futspring.backend.domain.daily.attendance.DailyAttendanceRepository;
import com.futspring.backend.domain.daily.DailyRepository;
import com.futspring.backend.domain.file.FileUploadService;
import com.futspring.backend.domain.pelada.dto.PeladaResponseDTO;
import com.futspring.backend.shared.exception.AppException;
import com.futspring.backend.shared.helper.PeladaAccessHelper;
import com.futspring.backend.shared.helper.UserAuthenticationHelper;
import com.futspring.backend.domain.stats.AggregateRebuildService;
import com.futspring.backend.domain.stats.model.RankingRepository;
import com.futspring.backend.support.MembershipStubs;
import com.futspring.backend.domain.user.User;
import com.futspring.backend.domain.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

import java.util.HashSet;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import com.futspring.backend.domain.pelada.invitation.PeladaInvitationService;
import com.futspring.backend.domain.pelada.member.PeladaMensalistaRepository;
import com.futspring.backend.domain.pelada.member.PeladaPlayerStarsRepository;

@ExtendWith(MockitoExtension.class)
class PeladaServiceImageTest {

    @Mock
    NotificationRepository notificationRepository;

    @Mock
    ApplicationEventPublisher eventPublisher;

    @Mock DailyRepository dailyRepository;
    @Mock DailyAttendanceRepository attendanceRepository;
    @Mock DailyAttendanceBumpRepository bumpRepository;
    @Mock PeladaMensalistaRepository mensalistaRepository;
    @Mock RankingRepository rankingRepository;
    @Mock MessageRepository messageRepository;
    @Mock DailyService dailyService;
    @Mock AggregateRebuildService aggregateRebuildService;
    @Mock
    PeladaRepository peladaRepository;

    @Mock
    UserRepository userRepository;

    @Mock
    FileUploadService fileUploadService;

    @Mock
    UserAuthenticationHelper userAuthHelper;

    @Mock
    PeladaPlayerStarsRepository playerStarsRepository;

    PeladaService peladaService;

    User admin;
    User member;
    Pelada pelada;

    @BeforeEach
    void setUp() {
        com.futspring.backend.domain.subscription.SubscriptionGuard subscriptionGuard =
                mock(com.futspring.backend.domain.subscription.SubscriptionGuard.class);
        peladaService = new PeladaService(mock(com.futspring.backend.domain.finance.FinancePreservation.class), peladaRepository, playerStarsRepository, mensalistaRepository, userRepository, dailyRepository, rankingRepository, messageRepository,
                fileUploadService, userAuthHelper, new PeladaAccessHelper(peladaRepository), dailyService, aggregateRebuildService,
                notificationRepository, mock(PeladaInvitationService.class), mock(com.futspring.backend.domain.subscription.SubscriptionService.class),
                subscriptionGuard,
                new PeladaSummaryAssembler(peladaRepository, dailyRepository, attendanceRepository, bumpRepository,
                        mensalistaRepository, subscriptionGuard, mock(com.futspring.backend.domain.finance.FinancePreservation.class),
                        mock(PeladaSeasonRepository.class), java.time.Clock.fixed(java.time.Instant.parse("2026-11-15T01:00:00Z"), java.time.ZoneOffset.UTC)),
                mock(PeladaSeasonRepository.class),
                java.time.Clock.fixed(java.time.Instant.parse("2027-01-01T01:00:00Z"), java.time.ZoneOffset.UTC));

        admin = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(1L).email("admin@example.com").username("admin").password("hash").build();
        member = User.builder().emailVerifiedAt(java.time.Instant.EPOCH).id(2L).email("member@example.com").username("member").password("hash").build();

        pelada = Pelada.builder()
                .id(10L)
                .name("Pelada Test")
                .dayOfWeek("MONDAY")
                .timeOfDay("18:00")
                .duration(1.5f)
                .members(new HashSet<>())
                .admins(new HashSet<>())
                .build();
        pelada.getMembers().add(admin);
        pelada.getMembers().add(member);
        pelada.getAdmins().add(admin);
        MembershipStubs.stubMembership(peladaRepository, pelada);
    }

    @Test
    void uploadPeladaImage_success() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
        when(peladaRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(fileUploadService.uploadImage(any())).thenReturn("new-cover.jpg");

        MockMultipartFile file = new MockMultipartFile("file", "cover.jpg", "image/jpeg", new byte[100]);
        PeladaResponseDTO result = peladaService.uploadPeladaImage(10L, file, "admin@example.com");

        assertThat(result).isNotNull();
        assertThat(result.image()).isEqualTo("new-cover.jpg");
        verify(fileUploadService).uploadImage(file);
    }

    @Test
    void uploadPeladaImage_nonAdminForbidden() {
        when(userAuthHelper.getAuthenticatedUser("member@example.com")).thenReturn(member);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));

        MockMultipartFile file = new MockMultipartFile("file", "cover.jpg", "image/jpeg", new byte[100]);

        assertThatThrownBy(() -> peladaService.uploadPeladaImage(10L, file, "member@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void uploadPeladaImage_peladaNotFound() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(99L)).thenReturn(Optional.empty());

        MockMultipartFile file = new MockMultipartFile("file", "cover.jpg", "image/jpeg", new byte[100]);

        assertThatThrownBy(() -> peladaService.uploadPeladaImage(99L, file, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void uploadPeladaImage_fileTooLarge() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
        when(fileUploadService.uploadImage(any())).thenThrow(new AppException(HttpStatus.BAD_REQUEST, "File size exceeds 5MB limit"));

        byte[] bigFile = new byte[6 * 1024 * 1024];
        MockMultipartFile file = new MockMultipartFile("file", "cover.jpg", "image/jpeg", bigFile);

        assertThatThrownBy(() -> peladaService.uploadPeladaImage(10L, file, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void uploadPeladaImage_invalidMimeType() {
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
        when(fileUploadService.uploadImage(any())).thenThrow(new AppException(HttpStatus.BAD_REQUEST, "Only JPEG, PNG, and WebP images are allowed"));

        MockMultipartFile file = new MockMultipartFile("file", "anim.gif", "image/gif", new byte[100]);

        assertThatThrownBy(() -> peladaService.uploadPeladaImage(10L, file, "admin@example.com"))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void uploadPeladaImage_deletesOldImage() {
        pelada.setImage("old-cover.jpg");

        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
        when(peladaRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(fileUploadService.uploadImage(any())).thenReturn("new-cover.png");

        MockMultipartFile file = new MockMultipartFile("file", "new-cover.png", "image/png", new byte[200]);
        peladaService.uploadPeladaImage(10L, file, "admin@example.com");

        verify(fileUploadService).deleteImageAfterCommit("old-cover.jpg");
    }

    @Test
    void removePeladaImage_clearsTheImageAndDeletesTheFileAfterCommit() {
        pelada.setImage("old.png");
        when(userAuthHelper.getAuthenticatedUser("admin@example.com")).thenReturn(admin);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));
        when(peladaRepository.save(pelada)).thenReturn(pelada);

        PeladaResponseDTO result = peladaService.removePeladaImage(10L, "admin@example.com");

        assertThat(result.image()).isNull();
        assertThat(pelada.getImage()).isNull();
        verify(fileUploadService).deleteImageAfterCommit("old.png");
    }

    @Test
    void removePeladaImage_notAdmin_throwsForbidden() {
        pelada.setImage("old.png");
        when(userAuthHelper.getAuthenticatedUser("member@example.com")).thenReturn(member);
        when(peladaRepository.findById(10L)).thenReturn(Optional.of(pelada));

        assertThatThrownBy(() -> peladaService.removePeladaImage(10L, "member@example.com"))
                .satisfies(e -> assertThat(((AppException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
        assertThat(pelada.getImage()).isEqualTo("old.png");
        verifyNoInteractions(fileUploadService);
    }
}
