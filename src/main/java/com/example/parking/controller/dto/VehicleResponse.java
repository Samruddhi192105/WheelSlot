package com.example.parking.controller.dto;

public record VehicleResponse(
        String licensePlate,
        int wheelCount,
        String parkedInSpaceId
) {}