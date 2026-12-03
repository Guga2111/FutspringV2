package com.futspring.backend.domain.stats.dto;

import com.futspring.backend.domain.stats.model.UserDailyStats;
import com.futspring.backend.domain.user.dto.PlayerIdentityDTO;

import java.time.LocalDate;
import java.util.List;

public record HomeSessionsDTO(List<SessionPoint> recent, LastSession last) {

    public record SessionPoint(Long id, LocalDate date, int goals, int assists) {
        public static SessionPoint from(UserDailyStats stats) {
            return new SessionPoint(stats.getDaily().getId(), stats.getDaily().getDailyDate(),
                    stats.getGoals(), stats.getAssists());
        }
    }

    public record LastSession(Long id, LocalDate date, String peladaName, String championImage,
                              boolean wonSession, int wins, int matchesPlayed, int goals, int assists,
                              Awards awards) {}

    public record Awards(List<PlayerIdentityDTO> artilheiro, List<PlayerIdentityDTO> garcom,
                         List<PlayerIdentityDTO> puskas, List<PlayerIdentityDTO> bolaMurcha) {}
}
