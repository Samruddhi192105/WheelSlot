package com.example.parking.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "parking_sessions")
public class ParkingSession {

    public enum Status {
        ACTIVE,
        COMPLETED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String licensePlate;

    @Column(nullable = false)
    private int wheelCount;

    @Column(nullable = false)
    private String parkingLotId;

    @Column(nullable = false)
    private String parkingLotName;

    @Column(nullable = false)
    private String parkingSpaceId;

    @Column(nullable = false)
    private String slotNumber;

    private String ownerId;

    private String allocatedBy;

    @Column(nullable = false)
    private OffsetDateTime entryTime = OffsetDateTime.now();

    private OffsetDateTime exitTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.ACTIVE;

    public ParkingSession() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getLicensePlate() { return licensePlate; }
    public void setLicensePlate(String licensePlate) { this.licensePlate = licensePlate; }
    public int getWheelCount() { return wheelCount; }
    public void setWheelCount(int wheelCount) { this.wheelCount = wheelCount; }
    public String getParkingLotId() { return parkingLotId; }
    public void setParkingLotId(String parkingLotId) { this.parkingLotId = parkingLotId; }
    public String getParkingLotName() { return parkingLotName; }
    public void setParkingLotName(String parkingLotName) { this.parkingLotName = parkingLotName; }
    public String getParkingSpaceId() { return parkingSpaceId; }
    public void setParkingSpaceId(String parkingSpaceId) { this.parkingSpaceId = parkingSpaceId; }
    public String getSlotNumber() { return slotNumber; }
    public void setSlotNumber(String slotNumber) { this.slotNumber = slotNumber; }
    public String getOwnerId() { return ownerId; }
    public void setOwnerId(String ownerId) { this.ownerId = ownerId; }
    public String getAllocatedBy() { return allocatedBy; }
    public void setAllocatedBy(String allocatedBy) { this.allocatedBy = allocatedBy; }
    public OffsetDateTime getEntryTime() { return entryTime; }
    public void setEntryTime(OffsetDateTime entryTime) { this.entryTime = entryTime; }
    public OffsetDateTime getExitTime() { return exitTime; }
    public void setExitTime(OffsetDateTime exitTime) { this.exitTime = exitTime; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
}
