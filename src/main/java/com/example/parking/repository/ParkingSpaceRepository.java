package com.example.parking.repository;

import com.example.parking.model.ParkingSpace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParkingSpaceRepository extends JpaRepository<ParkingSpace, String> {
    List<ParkingSpace> findByWheelCategoryAndIsOccupiedFalse(int wheelCategory);
    Optional<ParkingSpace> findByOccupiedByVehicleLicensePlate(String licensePlate);
    long countByWheelCategoryAndIsOccupiedFalse(int wheelCategory);
    void deleteByWheelCategory(int wheelCategory);
}
