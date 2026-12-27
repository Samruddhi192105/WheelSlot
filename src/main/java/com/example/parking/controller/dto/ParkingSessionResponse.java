package com.example.parking.controller.dto;

import java.time.OffsetDateTime;

public record ParkingSessionResponse(
        String id,
        String licensePlate,
        int wheelCount,
        String parkingLotId,
        String parkingLotName,
        String parkingSpaceId,
        String slotNumber,
        String ownerId,
        String allocatedBy,
        OffsetDateTime entryTime,
        OffsetDateTime exitTime,
        String status
) {}
