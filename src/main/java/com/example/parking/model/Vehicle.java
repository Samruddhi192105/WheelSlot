package com.example.parking.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "vehicles")
public class Vehicle {

    @Id
    private String licensePlate;
    private int wheelCount;
    @Column(nullable = true)
    private String parkedInSpaceId;
    @Column(nullable = true)
    private String ownerId;

    public Vehicle() {
    }

    public Vehicle(String licensePlate, int wheelCount) {
        this.licensePlate = licensePlate;
        this.wheelCount = wheelCount;
    }

    public String getLicensePlate() {
        return licensePlate;
    }

    public void setLicensePlate(String licensePlate) {
        this.licensePlate = licensePlate;
    }

    public int getWheelCount() {
        return wheelCount;
    }

    public void setWheelCount(int wheelCount) {
        this.wheelCount = wheelCount;
    }

    public String getParkedInSpaceId() {
        return parkedInSpaceId;
    }

    public void setParkedInSpaceId(String parkedInSpaceId) {
        this.parkedInSpaceId = parkedInSpaceId;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }
}
