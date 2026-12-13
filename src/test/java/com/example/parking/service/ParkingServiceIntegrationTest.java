package com.example.parking.service;

import com.example.parking.controller.dto.ParkingConfigurationRequest;
import com.example.parking.exception.ParkingException;
import com.example.parking.exception.ResourceNotFoundException;
import com.example.parking.repository.ParkingSpaceRepository;
import com.example.parking.repository.VehicleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class ParkingServiceIntegrationTest {

    @Autowired
    private ParkingService parkingService;
    @Autowired
    private ParkingSpaceRepository parkingSpaceRepository;
    @Autowired
    private VehicleRepository vehicleRepository;

    @BeforeEach
    void setUp() {
        parkingSpaceRepository.deleteAll();
        vehicleRepository.deleteAll();
    }

    @Test
    @DisplayName("Verify that configuring parking spaces correctly creates or updates the available spaces")
    void testConfigureParkingSpaces() {
        // Initial configuration
        List<ParkingConfigurationRequest> config1 = List.of(
                new ParkingConfigurationRequest(2, 5),
                new ParkingConfigurationRequest(4, 10)
        );
        parkingService.configureParkingSpaces(config1);

        assertThat(parkingSpaceRepository.countByWheelCategoryAndIsOccupiedFalse(2)).isEqualTo(5);
        assertThat(parkingSpaceRepository.countByWheelCategoryAndIsOccupiedFalse(4)).isEqualTo(10);
        assertThat(parkingSpaceRepository.count()).isEqualTo(15);

        // Update configuration
        List<ParkingConfigurationRequest> config2 = List.of(
                new ParkingConfigurationRequest(2, 3), // Reduce from 5 to 3
                new ParkingConfigurationRequest(3, 2)  // Add new category
        );
        parkingService.configureParkingSpaces(config2);

        assertThat(parkingSpaceRepository.countByWheelCategoryAndIsOccupiedFalse(2)).isEqualTo(3);
        assertThat(parkingSpaceRepository.countByWheelCategoryAndIsOccupiedFalse(3)).isEqualTo(2);
        assertThat(parkingSpaceRepository.countByWheelCategoryAndIsOccupiedFalse(4)).isEqualTo(10); // Unchanged
        assertThat(parkingSpaceRepository.count()).isEqualTo(15); // 3 (2-wheel) + 2 (3-wheel) + 10 (4-wheel)
    }

    @Test
    @DisplayName("Verify that a vehicle cannot be parked if no vacant space is available in its required wheel category")
    void testParkVehicleNoVacantSpace() {
        List<ParkingConfigurationRequest> config = List.of(
                new ParkingConfigurationRequest(2, 1) // Only one 2-wheel space
        );
        parkingService.configureParkingSpaces(config);

        parkingService.parkVehicle("VEH1", 2);
        assertThat(parkingSpaceRepository.countByWheelCategoryAndIsOccupiedFalse(2)).isEqualTo(0);

        assertThrows(ParkingException.class, () -> parkingService.parkVehicle("VEH2", 2),
                "Expected ParkingException when no vacant space, but it didn't throw");
    }

    @Test
    @DisplayName("Verify that vehicles with 2, 3, and 4 wheels can only be parked in spaces designated for their respective wheel category")
    void testParkVehicleCorrectCategory() {
        List<ParkingConfigurationRequest> config = List.of(
                new ParkingConfigurationRequest(2, 1),
                new ParkingConfigurationRequest(4, 1)
        );
        parkingService.configureParkingSpaces(config);

        parkingService.parkVehicle("CAR1", 4);
        assertThat(parkingSpaceRepository.findByOccupiedByVehicleLicensePlate("CAR1")).isPresent()
                .get().extracting("wheelCategory").isEqualTo(4);

        assertThrows(ParkingException.class, () -> parkingService.parkVehicle("BIKE1", 3),
                "Expected ParkingException for 3-wheel vehicle with no 3-wheel spaces");
    }

    @Test
    @DisplayName("Verify that unparking a vehicle correctly frees its occupied space")
    void testUnparkVehicleFreesSpace() {
        List<ParkingConfigurationRequest> config = List.of(new ParkingConfigurationRequest(4, 1));
        parkingService.configureParkingSpaces(config);

        parkingService.parkVehicle("CAR1", 4);
        assertThat(parkingSpaceRepository.countByWheelCategoryAndIsOccupiedFalse(4)).isEqualTo(0);

        parkingService.unparkVehicle("CAR1");
        assertThat(parkingSpaceRepository.countByWheelCategoryAndIsOccupiedFalse(4)).isEqualTo(1);
        assertThat(parkingSpaceRepository.findByOccupiedByVehicleLicensePlate("CAR1")).isEmpty();
        assertThat(vehicleRepository.findByLicensePlate("CAR1")).isPresent()
                .get().extracting("parkedInSpaceId").isNull();
    }

    @Test
    @DisplayName("Verify that the system accurately reports the number of vacant spaces for each wheel category in real-time")
    void testRealTimeVacantSpaces() {
        List<ParkingConfigurationRequest> config = List.of(
                new ParkingConfigurationRequest(2, 2),
                new ParkingConfigurationRequest(4, 3)
        );
        parkingService.configureParkingSpaces(config);

        Map<Integer, Long> vacantBeforeParking = parkingService.getVacantSpaces();
        assertThat(vacantBeforeParking).containsEntry(2, 2L).containsEntry(4, 3L);

        parkingService.parkVehicle("BIKE1", 2);
        parkingService.parkVehicle("CAR1", 4);

        Map<Integer, Long> vacantAfterParking = parkingService.getVacantSpaces();
        assertThat(vacantAfterParking).containsEntry(2, 1L).containsEntry(4, 2L);

        parkingService.unparkVehicle("BIKE1");

        Map<Integer, Long> vacantAfterUnparking = parkingService.getVacantSpaces();
        assertThat(vacantAfterUnparking).containsEntry(2, 2L).containsEntry(4, 2L);
    }

    @Test
    @DisplayName("Verify unparking a non-existent vehicle throws ResourceNotFoundException")
    void testUnparkNonExistentVehicle() {
        assertThrows(ResourceNotFoundException.class, () -> parkingService.unparkVehicle("NONEXISTENT"),
                "Expected ResourceNotFoundException for non-existent vehicle");
    }

    @Test
    @DisplayName("Verify unparking a vehicle that is not currently parked throws ParkingException")
    void testUnparkNotParkedVehicle() {
        vehicleRepository.save(new com.example.parking.model.Vehicle("VEHNP", 4)); // Vehicle exists but not parked
        assertThrows(ParkingException.class, () -> parkingService.unparkVehicle("VEHNP"),
                "Expected ParkingException for not-parked vehicle");
    }

    @Test
    @DisplayName("Verify parking an already parked vehicle throws ParkingException")
    void testParkAlreadyParkedVehicle() {
        List<ParkingConfigurationRequest> config = List.of(new ParkingConfigurationRequest(4, 2));
        parkingService.configureParkingSpaces(config);

        parkingService.parkVehicle("CAR1", 4);

        assertThrows(ParkingException.class, () -> parkingService.parkVehicle("CAR1", 4),
                "Expected ParkingException for already parked vehicle");
    }

    @Test
    @DisplayName("Test configure parking spaces with insufficient capacity for occupied spaces")
    void testConfigureParkingSpacesWithOccupiedSpaces() {
        List<ParkingConfigurationRequest> initialConfig = List.of(new ParkingConfigurationRequest(4, 2));
        parkingService.configureParkingSpaces(initialConfig);

        parkingService.parkVehicle("CAR1", 4);
        parkingService.parkVehicle("CAR2", 4);

        List<ParkingConfigurationRequest> newConfig = List.of(new ParkingConfigurationRequest(4, 1));

        assertThrows(ParkingException.class, () -> parkingService.configureParkingSpaces(newConfig),
                "Should throw exception when trying to reduce occupied spaces");
    }
}
