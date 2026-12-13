package com.example.parking.controller.dto;

public record ParkingResult(
        String licensePlate,
        int wheelCount,
        String slotNumber,
        String parkingSpaceId,
        String parkingLotId,
        String parkingLotName,
        String message
) {}
