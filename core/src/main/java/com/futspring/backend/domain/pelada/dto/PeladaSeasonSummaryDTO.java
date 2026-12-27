package com.futspring.backend.domain.pelada.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.futspring.backend.domain.pelada.award.AwardType;
import com.futspring.backend.domain.pelada.summary.SeasonSummary.MonthlyRecord;
import com.futspring.backend.domain.pelada.summary.SeasonSummary.Playmaker;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record PeladaSeasonSummaryDTO(
        long seasonId,
        LocalDate startsOn,
        LocalDate endsOn,
        Instant publishedAt,
        String title,
        LancesCoverDTO cover,
        long sessions,
        long matches,
        long goals,
        List<MonthlyRecord> goalRecords,
        List<MonthlyRecord> playerRecords,
        List<Award> awards) {

    public record Award(AwardType type, List<Winner> winners) {
    }

    public record Winner(Long userId, String username, int count, Integer attendancePercentage,
                         String profileImage, LancesCoverDTO photo, boolean photoUnavailable,
                         @JsonInclude(JsonInclude.Include.NON_NULL) Playmaker playmaker) {
    }
}
