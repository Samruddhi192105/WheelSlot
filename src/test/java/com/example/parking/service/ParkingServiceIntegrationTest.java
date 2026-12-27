package com.example.parking.service;

import com.example.parking.controller.dto.ParkingConfigurationRequest;
import com.example.parking.exception.ParkingException;
import com.example.parking.exception.ResourceNotFoundException;
import com.example.parking.repository.ParkingSpaceRepository;
import com.example.parking.repository.VehicleRepository;
import com.example.parking.repository.ParkingLotRepository;
import com.example.parking.controller.dto.ParkingLotRequest;
import com.example.parking.controller.dto.ParkingConfigurationRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;

import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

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
    @Autowired
    private ParkingLotRepository parkingLotRepository;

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

    @Test
    @DisplayName("Parking facilities have independent capacity and parking allocation")
    void testIndependentFacilities() {
        var lotA = parkingService.createParkingLot(new ParkingLotRequest(
                "Facility A", "A", "Address A", null, null, null, null, null, null, null, null, true));
        var lotB = parkingService.createParkingLot(new ParkingLotRequest(
                "Facility B", "B", "Address B", null, null, null, null, null, null, null, null, true));

        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(2, 1, lotA.id())));
        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(2, 2, lotB.id())));

        var resultA = parkingService.parkVehicle("A-001", 2, lotA.id());
        var resultB = parkingService.parkVehicle("B-001", 2, lotB.id());

        assertThat(resultA.parkingLotId()).isEqualTo(lotA.id());
        assertThat(resultB.parkingLotId()).isEqualTo(lotB.id());
        assertThat(parkingService.getVacantSpaces(lotA.id()).getOrDefault(2, 0L)).isEqualTo(0L);
        assertThat(parkingService.getVacantSpaces(lotB.id())).containsEntry(2, 1L);
    }

    @Test
    @DisplayName("Parking reports no configured spaces and rejects inactive facilities")
    void testAccurateFailureMessages() {
        var lot = parkingService.createParkingLot(new ParkingLotRequest(
                "Facility C", null, "Address C", null, null, null, null, null, null, null, null, true));

        var noSpaces = assertThrows(ParkingException.class,
                () -> parkingService.parkVehicle("C-001", 3, lot.id()));
        assertThat(noSpaces.getMessage()).contains("No parking spaces have been configured");

        parkingService.updateParkingLotStatus(lot.id(), false);
        var inactive = assertThrows(ParkingException.class,
                () -> parkingService.parkVehicle("C-002", 3, lot.id()));
        assertThat(inactive.getMessage()).isEqualTo("Selected parking facility is inactive.");

        assertThrows(ParkingException.class,
                () -> parkingService.parkVehicle("C-003", 5, lot.id()));
    }

    @Test
    @DisplayName("Concurrent requests cannot allocate the same final space")
    void testConcurrentAllocation() throws Exception {
        var lot = parkingService.createParkingLot(new ParkingLotRequest(
                "Concurrent Lot", null, "Address", null, null, null, null, null, null, null, null, true));
        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(4, 1, lot.id())));

        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<?> first = executor.submit((Callable<Void>) () -> {
                parkingService.parkVehicle("CON1", 4, lot.id());
                return null;
            });
            Future<?> second = executor.submit((Callable<Void>) () -> {
                parkingService.parkVehicle("CON2", 4, lot.id());
                return null;
            });

            int successes = 0;
            for (Future<?> future : List.of(first, second)) {
                try { future.get(); successes++; }
                catch (java.util.concurrent.ExecutionException ex) {
                    assertThat(ex.getCause()).isInstanceOf(ParkingException.class);
                }
            }
            assertThat(successes).isEqualTo(1);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    @DisplayName("Shrinking around an occupied higher slot and re-expanding does not collide on slot numbers")
    void testReconfigureAroundOccupiedHigherSlot() {
        var lot = parkingService.createParkingLot(new ParkingLotRequest(
                "Gap Lot", null, "Address", null, null, null, null, null, null, null, null, true));
        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(2, 2, lot.id())));

        var first = parkingService.parkVehicle("BIKE1", 2, lot.id());
        var second = parkingService.parkVehicle("BIKE2", 2, lot.id());
        assertThat(first.slotNumber()).isEqualTo("A-01");
        assertThat(second.slotNumber()).isEqualTo("A-02");

        // Free A-01 while A-02 remains occupied, then shrink to 1 (deletes A-01) and expand back to 2
        parkingService.unparkVehicle(" bike1 ");
        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(2, 1, lot.id())));
        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(2, 2, lot.id())));

        var spaces = parkingService.getParkingLotSpaces(lot.id());
        assertThat(spaces).extracting("slotNumber").containsExactly("A-01", "A-02");
        assertThat(parkingService.getVacantSpaces(lot.id())).containsEntry(2, 1L);
    }

    @Test
    @DisplayName("Unpark normalizes whitespace and casing and rejects blank plates")
    void testUnparkNormalizationAndValidation() {
        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(4, 1)));
        parkingService.parkVehicle("  mh12ab1234  ", 4);

        parkingService.unparkVehicle("  mh12ab1234 ");
        assertThat(parkingService.getVacantSpaces()).containsEntry(4, 1L);

        assertThrows(ParkingException.class, () -> parkingService.unparkVehicle("   "));
        assertThrows(ParkingException.class, () -> parkingService.unparkVehicle(null));
    }

    @Test
    @DisplayName("Spaces are sorted numerically and shrink removes highest slot number")
    void testNumericSlotOrdering() {
        var lot = parkingService.createParkingLot(new ParkingLotRequest(
                "Order Lot", null, "Address", null, null, null, null, null, null, null, null, true));
        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(2, 10, lot.id())));

        var spaces = parkingService.getParkingLotSpaces(lot.id());
        assertThat(spaces).extracting("slotNumber")
                .containsExactly("A-01", "A-02", "A-03", "A-04", "A-05", "A-06", "A-07", "A-08", "A-09", "A-10");

        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(2, 9, lot.id())));
        var reduced = parkingService.getParkingLotSpaces(lot.id());
        assertThat(reduced).extracting("slotNumber")
                .containsExactly("A-01", "A-02", "A-03", "A-04", "A-05", "A-06", "A-07", "A-08", "A-09");
    }

    @Test
    @DisplayName("Null configuration entries are rejected with ParkingException")
    void testNullConfigurationRejected() {
        assertThrows(ParkingException.class, () -> parkingService.configureParkingSpaces(null));
        assertThrows(ParkingException.class,
                () -> parkingService.configureParkingSpaces(java.util.Collections.singletonList(null)));
    }

    @Test
    @DisplayName("Reserved slots are excluded from automatic allocation and protected from removal")
    void testReservedSlotLifecycle() {
        var lot = parkingService.createParkingLot(new ParkingLotRequest(
                "Reserve Lot", null, "Address", null, null, null, null, null, null, null, null, true));
        parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(4, 2, lot.id())));

        var spaces = parkingService.getParkingLotSpaces(lot.id());
        var slot1 = spaces.get(0);
        var reserved = parkingService.updateSlotReservation(slot1.id(), true, "Fleet Director", null);
        assertThat(reserved.reserved()).isTrue();
        assertThat(reserved.reservedFor()).isEqualTo("Fleet Director");
        assertThat(parkingService.getVacantSpaces(lot.id())).containsEntry(4, 1L);

        var parked = parkingService.parkVehicle("RES001", 4, lot.id());
        assertThat(parked.slotNumber()).isEqualTo("C-02");

        assertThrows(ParkingException.class,
                () -> parkingService.configureParkingSpaces(List.of(new ParkingConfigurationRequest(4, 1, lot.id()))));

        var sessions = parkingService.getSessionsForUser(null);
        assertThat(sessions).isNotEmpty();
        assertThat(sessions.get(0).status()).isEqualTo("ACTIVE");

        parkingService.unparkVehicle("RES001");
        assertThat(parkingService.getSessionsForUser(null).get(0).status()).isEqualTo("COMPLETED");
    }
}
