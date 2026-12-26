package com.futspring.backend.domain.pelada.summary;

import com.futspring.backend.domain.pelada.award.AwardType;

public record LancesHighlightPhoto(AwardType awardType, long userId, String image, int x, int y, int zoom) {
}
