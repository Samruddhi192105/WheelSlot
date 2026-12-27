package com.example.parking.controller.dto;

import java.time.OffsetDateTime;

public record UserResponse(
        String id,
        String fullName,
        String email,
        String role,
        boolean active,
        OffsetDateTime createdAt
) {}
