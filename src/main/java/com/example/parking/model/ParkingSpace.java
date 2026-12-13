package com.example.parking.model;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "parking_spaces")
public class ParkingSpace {

    @Id
    private String id;
    private int wheelCategory;
    private boolean isOccupied;
    @Column(unique = true, nullable = true)
    private String occupiedByVehicleLicensePlate;

    public ParkingSpace() {
        this.id = UUID.randomUUID().toString();
    }

    public ParkingSpace(int wheelCategory) {
        this();
        this.wheelCategory = wheelCategory;
        this.isOccupied = false;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public int getWheelCategory() {
        return wheelCategory;
    }

    public void setWheelCategory(int wheelCategory) {
        this.wheelCategory = wheelCategory;
    }

    public boolean getIsOccupied() {
        return isOccupied;
    }

    public void setIsOccupied(boolean occupied) {
        isOccupied = occupied;
    }

    public String getOccupiedByVehicleLicensePlate() {
        return occupiedByVehicleLicensePlate;
    }

    public void setOccupiedByVehicleLicensePlate(String occupiedByVehicleLicensePlate) {
        this.occupiedByVehicleLicensePlate = occupiedByVehicleLicensePlate;
    }
}
