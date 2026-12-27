package com.example.parking.controller.dto;

public record ParkRequest(String licensePlate, int wheelCount, String parkingLotId, String preferredSpaceId) {
    public ParkRequest(String licensePlate, int wheelCount, String parkingLotId) {
        this(licensePlate, wheelCount, parkingLotId, null);
    }
}

