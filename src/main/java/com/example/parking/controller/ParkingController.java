package com.example.parking.controller;

import com.example.parking.controller.dto.ParkRequest;
import com.example.parking.controller.dto.ParkingConfigurationRequest;
import com.example.parking.controller.dto.UnparkRequest;
import com.example.parking.service.ParkingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<String> configureParkingSpaces(@RequestBody List<ParkingConfigurationRequest> configurations) {
        parkingService.configureParkingSpaces(configurations);
        return new ResponseEntity<>("Parking spaces configured successfully.", HttpStatus.OK);
    }

    @GetMapping("/parking-spaces/vacancy")
    public ResponseEntity<Map<Integer, Long>> getVacantSpaces() {
        Map<Integer, Long> vacantSpaces = parkingService.getVacantSpaces();
        return new ResponseEntity<>(vacantSpaces, HttpStatus.OK);
    }

    @PostMapping("/park")
    public ResponseEntity<String> parkVehicle(@RequestBody ParkRequest request) {
        parkingService.parkVehicle(request.licensePlate(), request.wheelCount());
        return new ResponseEntity<>("Vehicle parked successfully.", HttpStatus.OK);
    }

    @PostMapping("/unpark")
    public ResponseEntity<String> unparkVehicle(@RequestBody UnparkRequest request) {
        parkingService.unparkVehicle(request.licensePlate());
        return new ResponseEntity<>("Vehicle unparked successfully.", HttpStatus.OK);
    }
}
