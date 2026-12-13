package com.example.parking.controller.dto;

import java.time.LocalTime;
import java.time.OffsetDateTime;

public record ParkingLotResponse(
        String id, String name, String description, String address, String city, String state,
        String postalCode, Double latitude, Double longitude, String contactNumber,
        LocalTime openingTime, LocalTime closingTime, boolean active, OffsetDateTime createdAt,
        long totalSpaces, long availableSpaces
) {}
