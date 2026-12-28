package com.futspring.backend.domain.pelada.summary;

import com.futspring.backend.domain.pelada.award.AwardType;

import java.util.List;

/** Results captured at rollover. Player profile data is resolved only when authorized members read it. */
public record SeasonSummary(
        long sessions,
        long matches,
        long goals,
        List<MonthlyRecord> goalRecords,
        List<MonthlyRecord> playerRecords,
        List<Award> awards) {

    public record MonthlyRecord(String month, long count) {
    }

    public record Award(AwardType type, List<Winner> winners) {
    }

    public record Winner(Long userId, int count, Integer attendancePercentage, Playmaker playmaker) {
    }

    public record Playmaker(long goals, long assists) {
    }
}
