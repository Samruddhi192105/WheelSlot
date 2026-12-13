package com.example.parking.controller.dto;

public record ParkingSpaceResponse(
        String id,
        String slotNumber,
        int wheelCategory,
        boolean occupied,
        String occupiedByVehicleLicensePlate,
        String parkingLotId,
        String parkingLotName
) {
    public ParkingSpaceResponse(String id, int wheelCategory, boolean occupied, String occupiedByVehicleLicensePlate) {
        this(id, id, wheelCategory, occupied, occupiedByVehicleLicensePlate, null, null);
    }
}