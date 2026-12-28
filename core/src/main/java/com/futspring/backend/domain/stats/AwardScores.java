package com.futspring.backend.domain.stats;

import com.futspring.backend.domain.pelada.award.AwardType;

import java.util.Collection;
import java.util.List;
import java.util.function.ToLongFunction;

/** Sporting criteria shared by session awards and period highlights. */
public record AwardScores(long goals, long assists, long matchWins, long sessions, long sessionWins) {

    public static final List<AwardType> SESSION_AUTOMATIC =
            List.of(AwardType.ARTILHEIRO, AwardType.GARCOM, AwardType.PLAYMAKER);

    public static AwardScores contributions(long goals, long assists) {
        return new AwardScores(goals, assists, 0, 0, 0);
    }

    public AwardScores plusContributions(AwardScores other) {
        return contributions(goals + other.goals, assists + other.assists);
    }

    public long score(AwardType type) {
        return switch (type) {
            case ARTILHEIRO -> goals;
            case GARCOM -> assists;
            case PLAYMAKER -> goals + assists;
            case MAIOR_VENCEDOR -> matchWins;
            case MAIS_PRESENTE -> sessions;
            case REI_DA_PELADA -> sessionWins;
            case PUSKAS, BOLA_MURCHA -> throw new IllegalArgumentException("Award requires a recorded choice");
        };
    }

    public static <T> List<T> leaders(Collection<T> players, ToLongFunction<T> score) {
        long best = players.stream().mapToLong(score).max().orElse(0);
        return best > 0 ? players.stream().filter(player -> score.applyAsLong(player) == best).toList() : List.of();
    }
}
