package com.example.parking.controller.dto;

import java.time.LocalTime;

public record ParkingLotRequest(
        String name,
        String description,
        String address,
        String city,
        String state,
        String postalCode,
        Double latitude,
        Double longitude,
        String contactNumber,
        LocalTime openingTime,
        LocalTime closingTime,
        Boolean active
) {}
