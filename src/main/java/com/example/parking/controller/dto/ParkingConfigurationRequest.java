package com.example.parking.controller.dto;

public record ParkingConfigurationRequest(int wheelCategory, int count, String parkingLotId) {
    public ParkingConfigurationRequest(int wheelCategory, int count) {
        this(wheelCategory, count, null);
    }
}
