package com.futspring.backend.domain.daily;

import com.futspring.backend.domain.pelada.Pelada;
import com.futspring.backend.shared.entity.EntityIdentity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "dailies")
@Getter
@Setter
@ToString(onlyExplicitlyIncluded = true)
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Daily {

    @Id
    @ToString.Include
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pelada_id", nullable = false)
    private Pelada pelada;

    // Read V26's existing link for calendar validation. Session assignment owns writes to it.
    @Setter(AccessLevel.NONE)
    @Column(name = "season_id", insertable = false, updatable = false)
    private Long seasonId;

    @Column(nullable = false)
    private LocalDate dailyDate;

    @Column(nullable = false)
    private String dailyTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private DailyStatus status = DailyStatus.SCHEDULED;

    @Column(nullable = false)
    @Builder.Default
    private boolean isFinished = false;

    private String championImage;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Override
    public boolean equals(Object o) {
        return o instanceof Daily other && EntityIdentity.sameEntity(this, o, getId(), other.getId());
    }

    @Override
    public int hashCode() {
        return EntityIdentity.effectiveClass(this).hashCode();
    }
}
