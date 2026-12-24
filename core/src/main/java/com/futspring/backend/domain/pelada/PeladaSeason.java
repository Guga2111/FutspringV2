package com.futspring.backend.domain.pelada;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDate;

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

    static PeladaSeason first(Pelada pelada, LocalDate startsOn, LocalDate endsOn) {
        PeladaSeason season = new PeladaSeason();
        season.pelada = pelada;
        season.startsOn = startsOn;
        season.firstSeason = true;
        season.changeEnd(endsOn);
        return season;
    }

    LocalDate endsOn() {
        return endsBefore.minusDays(1);
    }

    void changeEnd(LocalDate endsOn) {
        endsBefore = endsOn.plusDays(1);
    }
}
