package com.example.parking.controller.dto;

import java.time.OffsetDateTime;

public record ParkingSpaceResponse(
        String id,
        String slotNumber,
        int wheelCategory,
        boolean occupied,
        String occupiedByVehicleLicensePlate,
        String parkingLotId,
        String parkingLotName,
        boolean reserved,
        String reservedFor,
        OffsetDateTime entryTime
) {
    public ParkingSpaceResponse(String id, int wheelCategory, boolean occupied, String occupiedByVehicleLicensePlate) {
        this(id, id, wheelCategory, occupied, occupiedByVehicleLicensePlate, null, null, false, null, null);
    }

    public ParkingSpaceResponse(String id, String slotNumber, int wheelCategory, boolean occupied,
                                String occupiedByVehicleLicensePlate, String parkingLotId, String parkingLotName) {
        this(id, slotNumber, wheelCategory, occupied, occupiedByVehicleLicensePlate, parkingLotId, parkingLotName, false, null, null);
    }
}
