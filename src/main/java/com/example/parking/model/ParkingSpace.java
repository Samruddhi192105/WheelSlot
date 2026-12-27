package com.example.parking.model;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "parking_spaces",
        uniqueConstraints = @UniqueConstraint(name = "uk_parking_lot_slot", columnNames = {"parking_lot_id", "slot_number"}))
public class ParkingSpace {

    @Id
    private String id;
    private int wheelCategory;
    private boolean isOccupied;
    @Column(unique = true, nullable = true)
    private String occupiedByVehicleLicensePlate;
    @Column(name = "slot_number")
    private String slotNumber;
    @Column(nullable = false)
    private boolean reserved = false;
    private String reservedFor;
    private String reservedByUserId;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parking_lot_id")
    private ParkingLot parkingLot;

    public ParkingSpace() {
        this.id = UUID.randomUUID().toString();
    }

    public ParkingSpace(int wheelCategory) {
        this();
        this.wheelCategory = wheelCategory;
        this.isOccupied = false;
    }
    public ParkingSpace(ParkingLot parkingLot, int wheelCategory, String slotNumber) {
        this();
        this.parkingLot = parkingLot;
        this.wheelCategory = wheelCategory;
        this.slotNumber = slotNumber;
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
    public String getSlotNumber() { return slotNumber; }
    public void setSlotNumber(String slotNumber) { this.slotNumber = slotNumber; }
    public boolean isReserved() { return reserved; }
    public void setReserved(boolean reserved) { this.reserved = reserved; }
    public String getReservedFor() { return reservedFor; }
    public void setReservedFor(String reservedFor) { this.reservedFor = reservedFor; }
    public String getReservedByUserId() { return reservedByUserId; }
    public void setReservedByUserId(String reservedByUserId) { this.reservedByUserId = reservedByUserId; }
    public ParkingLot getParkingLot() { return parkingLot; }
    public void setParkingLot(ParkingLot parkingLot) { this.parkingLot = parkingLot; }
}
