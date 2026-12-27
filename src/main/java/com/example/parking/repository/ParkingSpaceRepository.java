package com.example.parking.repository;

import com.example.parking.model.ParkingSpace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParkingSpaceRepository extends JpaRepository<ParkingSpace, String> {
    List<ParkingSpace> findByWheelCategoryAndIsOccupiedFalse(int wheelCategory);
    List<ParkingSpace> findByParkingLotIdAndWheelCategoryAndIsOccupiedFalse(String parkingLotId, int wheelCategory);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from ParkingSpace s where s.parkingLot.id = :lotId and s.wheelCategory = :wheelCategory and s.isOccupied = false and s.reserved = false order by s.slotNumber")
    List<ParkingSpace> findVacantForAllocation(@Param("lotId") String parkingLotId, @Param("wheelCategory") int wheelCategory);
    long countByParkingLotIdAndWheelCategory(String parkingLotId, int wheelCategory);
    long countByParkingLotIdAndWheelCategoryAndIsOccupiedTrue(String parkingLotId, int wheelCategory);
    long countByParkingLotIdAndIsOccupiedFalse(String parkingLotId);
    long countByParkingLotIdAndIsOccupiedFalseAndReservedFalse(String parkingLotId);
    long countByParkingLotId(String parkingLotId);
    List<ParkingSpace> findByParkingLotId(String parkingLotId);
    Optional<ParkingSpace> findByOccupiedByVehicleLicensePlate(String licensePlate);
    long countByWheelCategoryAndIsOccupiedFalse(int wheelCategory);
    void deleteByWheelCategory(int wheelCategory);
}
