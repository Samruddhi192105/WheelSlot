package com.example.parking.controller;

import com.example.parking.controller.dto.ParkRequest;
import com.example.parking.controller.dto.ParkingConfigurationRequest;
import com.example.parking.controller.dto.ParkingLotRequest;
import com.example.parking.controller.dto.ParkingLotResponse;
import com.example.parking.controller.dto.ParkingLotStatusRequest;
import com.example.parking.controller.dto.ParkingResult;
import com.example.parking.controller.dto.ParkingSessionResponse;
import com.example.parking.controller.dto.ParkingSpaceResponse;
import com.example.parking.controller.dto.SlotReservationRequest;
import com.example.parking.controller.dto.UnparkRequest;
import com.example.parking.controller.dto.VehicleRequest;
import com.example.parking.controller.dto.VehicleResponse;
import com.example.parking.exception.ParkingException;
import com.example.parking.model.User;
import com.example.parking.service.ParkingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/parking-system")
public class ParkingController {

    private final ParkingService parkingService;

    public ParkingController(ParkingService parkingService) {
        this.parkingService = parkingService;
    }

    @PostMapping("/parking-spaces/configure")
    public ResponseEntity<String> configureParkingSpaces(
            @RequestBody List<ParkingConfigurationRequest> configurations) {
        parkingService.configureParkingSpaces(configurations);
        return new ResponseEntity<>("Parking spaces configured successfully.", HttpStatus.OK);
    }

    @GetMapping("/parking-spaces/vacancy")
    public ResponseEntity<Map<Integer, Long>> getVacantSpaces() {
        return new ResponseEntity<>(parkingService.getVacantSpaces(), HttpStatus.OK);
    }

    @GetMapping("/parking-spaces")
    public ResponseEntity<List<ParkingSpaceResponse>> getAllParkingSpaces() {
        return ResponseEntity.ok(parkingService.getAllParkingSpaces());
    }

    @PatchMapping("/parking-spaces/{id}/reservation")
    public ResponseEntity<ParkingSpaceResponse> updateSlotReservation(
            @PathVariable String id,
            @RequestBody SlotReservationRequest request,
            @AuthenticationPrincipal User user) {
        if (request == null) {
            throw new ParkingException("Reservation request body is required.");
        }
        return ResponseEntity.ok(parkingService.updateSlotReservation(id, request.reserved(), request.reservedFor(), user));
    }

    @PostMapping("/parking-lots")
    public ResponseEntity<ParkingLotResponse> createParkingLot(@RequestBody ParkingLotRequest request) {
        return new ResponseEntity<>(parkingService.createParkingLot(request), HttpStatus.CREATED);
    }

    @GetMapping("/parking-lots")
    public ResponseEntity<List<ParkingLotResponse>> getParkingLots() {
        return ResponseEntity.ok(parkingService.getParkingLots());
    }

    @GetMapping("/parking-lots/{id}")
    public ResponseEntity<ParkingLotResponse> getParkingLot(@PathVariable String id) {
        return ResponseEntity.ok(parkingService.getParkingLot(id));
    }

    @PutMapping("/parking-lots/{id}")
    public ResponseEntity<ParkingLotResponse> updateParkingLot(@PathVariable String id,
                                                               @RequestBody ParkingLotRequest request) {
        return ResponseEntity.ok(parkingService.updateParkingLot(id, request));
    }

    @PatchMapping("/parking-lots/{id}/status")
    public ResponseEntity<ParkingLotResponse> updateParkingLotStatus(@PathVariable String id,
                                                                     @RequestBody ParkingLotStatusRequest request) {
        if (request == null) {
            throw new ParkingException("Facility status request body is required.");
        }
        return ResponseEntity.ok(parkingService.updateParkingLotStatus(id, request.active()));
    }

    @GetMapping("/parking-lots/{id}/spaces")
    public ResponseEntity<List<ParkingSpaceResponse>> getParkingLotSpaces(@PathVariable String id) {
        return ResponseEntity.ok(parkingService.getParkingLotSpaces(id));
    }

    @GetMapping("/parking-lots/{id}/vacancy")
    public ResponseEntity<Map<Integer, Long>> getParkingLotVacancy(@PathVariable String id) {
        return ResponseEntity.ok(parkingService.getVacantSpaces(id));
    }

    @PostMapping("/parking-lots/{id}/spaces/configure")
    public ResponseEntity<String> configureParkingLotSpaces(@PathVariable String id,
            @RequestBody List<ParkingConfigurationRequest> configurations) {
        if (configurations == null) {
            throw new ParkingException("Parking configuration list is required.");
        }
        parkingService.getParkingLot(id);
        List<ParkingConfigurationRequest> lotConfigurations = configurations.stream()
                .map(c -> {
                    if (c == null) {
                        throw new ParkingException("Parking configuration entry cannot be null.");
                    }
                    return new ParkingConfigurationRequest(c.wheelCategory(), c.count(), id);
                })
                .toList();
        parkingService.configureParkingSpaces(lotConfigurations);
        return ResponseEntity.ok("Parking spaces configured successfully.");
    }

    @GetMapping("/vehicles")
    public ResponseEntity<List<VehicleResponse>> getAllVehicles(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(parkingService.getVehiclesForUser(user));
    }

    @PostMapping("/vehicles")
    public ResponseEntity<VehicleResponse> registerVehicle(
            @RequestBody VehicleRequest request,
            @AuthenticationPrincipal User user) {
        return new ResponseEntity<>(parkingService.registerVehicle(request, user), HttpStatus.CREATED);
    }

    @DeleteMapping("/vehicles/{licensePlate}")
    public ResponseEntity<String> deleteVehicle(
            @PathVariable String licensePlate,
            @AuthenticationPrincipal User user) {
        parkingService.deleteVehicle(licensePlate, user);
        return ResponseEntity.ok("Vehicle removed successfully.");
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<ParkingSessionResponse>> getSessions(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(parkingService.getSessionsForUser(user));
    }

    @PostMapping("/park")
    public ResponseEntity<ParkingResult> parkVehicle(
            @RequestBody ParkRequest request,
            @AuthenticationPrincipal User user) {
        if (request == null) {
            throw new ParkingException("Parking request body is required.");
        }
        return ResponseEntity.ok(parkingService.parkVehicle(
                request.licensePlate(), request.wheelCount(), request.parkingLotId(), user, request.preferredSpaceId()));
    }

    @PostMapping("/unpark")
    public ResponseEntity<String> unparkVehicle(
            @RequestBody UnparkRequest request,
            @AuthenticationPrincipal User user) {
        if (request == null) {
            throw new ParkingException("Unpark request body is required.");
        }
        parkingService.unparkVehicle(request.licensePlate(), user);
        return new ResponseEntity<>("Vehicle unparked successfully.", HttpStatus.OK);
    }
}
