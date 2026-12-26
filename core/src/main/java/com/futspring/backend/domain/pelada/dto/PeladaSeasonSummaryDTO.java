package com.futspring.backend.domain.pelada.dto;

import com.futspring.backend.domain.pelada.award.AwardType;
import com.futspring.backend.domain.pelada.summary.SeasonSummary.MonthlyRecord;

import java.util.List;

public record PeladaSeasonSummaryDTO(
        long seasonId,
        long sessions,
        long matches,
        long goals,
        List<MonthlyRecord> goalRecords,
        List<MonthlyRecord> playerRecords,
        List<Award> awards) {

    public record Award(AwardType type, List<Winner> winners) {
    }

    public record Winner(Long userId, String username, int count, Integer attendancePercentage) {
    }
}
