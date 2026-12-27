package com.example.parking.controller.dto;

public record LoginRequest(String email, String password, String expectedRole) {
    public LoginRequest(String email, String password) {
        this(email, password, null);
    }
}
