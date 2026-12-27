package com.example.parking.controller.dto;

public record VehicleResponse(
        String licensePlate,
        int wheelCount,
        String parkedInSpaceId,
        String ownerId,
        String slotNumber,
        String parkingLotId,
        String parkingLotName
) {
    public VehicleResponse(String licensePlate, int wheelCount, String parkedInSpaceId) {
        this(licensePlate, wheelCount, parkedInSpaceId, null, null, null, null);
    }
}
