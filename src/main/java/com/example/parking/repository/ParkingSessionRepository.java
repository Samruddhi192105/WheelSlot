package com.example.parking.repository;

import com.example.parking.model.ParkingSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ParkingSessionRepository extends JpaRepository<ParkingSession, String> {
    List<ParkingSession> findAllByOrderByEntryTimeDesc();
    List<ParkingSession> findByOwnerIdOrderByEntryTimeDesc(String ownerId);
    Optional<ParkingSession> findFirstByParkingSpaceIdAndStatusOrderByEntryTimeDesc(
            String parkingSpaceId, ParkingSession.Status status);
    Optional<ParkingSession> findFirstByLicensePlateAndStatusOrderByEntryTimeDesc(
            String licensePlate, ParkingSession.Status status);
}
