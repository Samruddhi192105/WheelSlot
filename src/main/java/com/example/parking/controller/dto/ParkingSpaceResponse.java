package com.example.parking.controller.dto;

public record ParkingSpaceResponse(
        String id,
        int wheelCategory,
        boolean occupied,
        String occupiedByVehicleLicensePlate
) {}