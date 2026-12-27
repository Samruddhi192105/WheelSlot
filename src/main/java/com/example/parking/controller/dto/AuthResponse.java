package com.example.parking.controller.dto;

public record AuthResponse(String token, long expiresInMs, UserResponse user) {}
