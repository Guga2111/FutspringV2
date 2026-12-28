package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.pelada.dto.LancesCoverDTO;
import com.futspring.backend.domain.pelada.award.AwardType;
import com.futspring.backend.domain.pelada.summary.LancesHighlightPhoto;
import com.futspring.backend.domain.pelada.summary.SeasonSummary;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "pelada_seasons")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PeladaSeason {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pelada_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Pelada pelada;

    @Column(name = "starts_on", nullable = false)
    private LocalDate startsOn;

    @Column(name = "ends_before", nullable = false)
    private LocalDate endsBefore;

    @Column(name = "first_season", nullable = false)
    private boolean firstSeason;

    @Column(name = "closed_at")
    private Instant closedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "summary")
    private SeasonSummary summary;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "edition_title", length = 32)
    private String editionTitle;

    @Column(name = "cover_image")
    private String coverImage;

    @Column(name = "cover_x", nullable = false)
    private int coverX = 50;

    @Column(name = "cover_y", nullable = false)
    private int coverY = 50;

    @Column(name = "cover_zoom", nullable = false)
    private int coverZoom = 100;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "highlight_photos", nullable = false)
    private List<LancesHighlightPhoto> highlightPhotos = List.of();

    void selectHighlightPhoto(AwardType awardType, long userId, LancesHighlightPhoto photo) {
        var updated = new ArrayList<>(highlightPhotos);
        updated.removeIf(existing -> existing.awardType() == awardType && existing.userId() == userId);
        if (photo != null) updated.add(photo);
        highlightPhotos = List.copyOf(updated);
    }

    void customize(String title, String image, int x, int y, int zoom) {
        editionTitle = title == null || title.isBlank() ? null : title.strip();
        coverImage = image;
        coverX = image == null ? 50 : x;
        coverY = image == null ? 50 : y;
        coverZoom = image == null ? 100 : zoom;
    }

    public LancesCoverDTO lancesCover() {
        return LancesCoverDTO.of(coverImage, coverX, coverY, coverZoom);
    }

    void publish(Instant now) {
        publishedAt = now;
    }

    @Column(name = "period_revision", nullable = false)
    private int periodRevision;

    @Column(name = "confirmed_renewal", nullable = false)
    private boolean confirmedRenewal;

    static PeladaSeason first(Pelada pelada, LocalDate startsOn, LocalDate endsOn) {
        PeladaSeason season = new PeladaSeason(pelada, startsOn, endsOn);
        season.firstSeason = true;
        return season;
    }

    static PeladaSeason successor(Pelada pelada, LocalDate startsOn, LocalDate endsOn, boolean confirmed) {
        PeladaSeason season = new PeladaSeason(pelada, startsOn, endsOn);
        season.confirmedRenewal = confirmed;
        return season;
    }

    private PeladaSeason(Pelada pelada, LocalDate startsOn, LocalDate endsOn) {
        this.pelada = pelada;
        this.startsOn = startsOn;
        this.endsBefore = endsOn.plusDays(1);
    }

    LocalDate endsOn() {
        return endsBefore.minusDays(1);
    }

    void changePeriod(LocalDate startsOn, LocalDate endsOn) {
        this.startsOn = startsOn;
        endsBefore = endsOn.plusDays(1);
        periodRevision++;
    }

    void confirmRenewal(LocalDate startsOn, LocalDate endsOn) {
        changePeriod(startsOn, endsOn);
        confirmedRenewal = true;
    }

    void close(Instant now) {
        closedAt = now;
    }

    void recordSummary(SeasonSummary summary) {
        this.summary = summary;
    }
}
