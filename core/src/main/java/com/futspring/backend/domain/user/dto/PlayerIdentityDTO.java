package com.futspring.backend.domain.user.dto;

import com.futspring.backend.domain.user.User;

public record PlayerIdentityDTO(Long id, String username, String image) {

    public static PlayerIdentityDTO from(User user) {
        return new PlayerIdentityDTO(user.getId(), user.getUsername(), user.getImage());
    }
}
