package com.futspring.backend.domain.pelada.award;

import java.util.Arrays;
import java.util.List;

public enum AwardType {
    ARTILHEIRO(1, "Artilheiro", "Mais gols"),
    GARCOM(2, "Garçom", "Mais assistências"),
    PLAYMAKER(4, "Playmaker", "Gols + assistências"),
    PUSKAS(8, "Puskás", "Gols mais bonitos"),
    BOLA_MURCHA(16, "Bola Murcha", "Escolha da turma"),
    MAIOR_VENCEDOR(32, "Maior vencedor", "Vitórias em partidas"),
    MAIS_PRESENTE(64, "Mais presente", "Sessões disputadas"),
    REI_DA_PELADA(128, "Rei da pelada", "Títulos de sessão");

    public static final int DEFAULT_MASK = ARTILHEIRO.bit | GARCOM.bit;

    // These bits are persisted. Keep them stable when reordering or adding categories.
    private final int bit;
    private final String label;
    private final String criterion;

    AwardType(int bit, String label, String criterion) {
        this.bit = bit;
        this.label = label;
        this.criterion = criterion;
    }

    public String label() {
        return label;
    }

    public String criterion() {
        return criterion;
    }

    public static List<AwardType> selectedBy(int mask) {
        return Arrays.stream(values()).filter(type -> (mask & type.bit) != 0).toList();
    }

    public static int maskOf(Iterable<AwardType> types) {
        int mask = 0;
        for (AwardType type : types) {
            mask |= type.bit;
        }
        return mask;
    }
}
