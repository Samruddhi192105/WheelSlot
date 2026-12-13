package com.example.parking.service;

import com.example.parking.controller.dto.ParkingConfigurationRequest;
import com.example.parking.controller.dto.ParkingSpaceResponse;
import com.example.parking.controller.dto.VehicleResponse;
import com.example.parking.exception.ParkingException;
import com.example.parking.exception.ResourceNotFoundException;
import com.example.parking.model.ParkingSpace;
import com.example.parking.model.Vehicle;
import com.example.parking.repository.ParkingSpaceRepository;
import com.example.parking.repository.VehicleRepository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ParkingService {

    private final ParkingSpaceRepository parkingSpaceRepository;
    private final VehicleRepository vehicleRepository;

    public ParkingService(ParkingSpaceRepository parkingSpaceRepository, VehicleRepository vehicleRepository) {
        this.parkingSpaceRepository = parkingSpaceRepository;
        this.vehicleRepository = vehicleRepository;
    }

    @Transactional
    public void configureParkingSpaces(List<ParkingConfigurationRequest> configurations) {
        for (ParkingConfigurationRequest config : configurations) {
            int wheelCategory = config.wheelCategory();
            int count = config.count();

            parkingSpaceRepository.findAll().stream()
                    .filter(space -> space.getWheelCategory() == wheelCategory && !space.getIsOccupied())
                    .forEach(parkingSpaceRepository::delete);

            long occupiedCount = parkingSpaceRepository.findAll().stream()
                    .filter(space -> space.getWheelCategory() == wheelCategory && space.getIsOccupied())
                    .count();

            if (count < occupiedCount) {
                throw new ParkingException("Cannot reduce parking spaces for category " + wheelCategory + ". " +
                        "There are " + occupiedCount + " occupied spaces, but requested count is " + count + ".");
            }

            long currentCount = parkingSpaceRepository.findAll().stream()
                    .filter(space -> space.getWheelCategory() == wheelCategory)
                    .count();

            for (long i = currentCount; i < count; i++) {
                parkingSpaceRepository.save(new ParkingSpace(wheelCategory));
            }
        }
    }

    public Map<Integer, Long> getVacantSpaces() {
        return parkingSpaceRepository.findAll().stream()
                .filter(space -> !space.getIsOccupied())
                .collect(Collectors.groupingBy(ParkingSpace::getWheelCategory, Collectors.counting()));
    }

    public List<ParkingSpaceResponse> getAllParkingSpaces() {
        return parkingSpaceRepository.findAll().stream()
                .map(space -> new ParkingSpaceResponse(
                        space.getId(),
                        space.getWheelCategory(),
                        space.getIsOccupied(),
                        space.getOccupiedByVehicleLicensePlate()
                ))
                .toList();
    }

    public List<VehicleResponse> getAllVehicles() {
        return vehicleRepository.findAll().stream()
                .map(vehicle -> new VehicleResponse(
                        vehicle.getLicensePlate(),
                        vehicle.getWheelCount(),
                        vehicle.getParkedInSpaceId()
                ))
                .toList();
    }

    @Transactional
    public void parkVehicle(String licensePlate, int wheelCount) {
        Optional<Vehicle> existingVehicle = vehicleRepository.findByLicensePlate(licensePlate);
        if (existingVehicle.isPresent() && existingVehicle.get().getParkedInSpaceId() != null) {
            throw new ParkingException("Vehicle with license plate " + licensePlate + " is already parked.");
        }

        List<ParkingSpace> availableSpaces =
                parkingSpaceRepository.findByWheelCategoryAndIsOccupiedFalse(wheelCount);

        if (availableSpaces.isEmpty()) {
            throw new ParkingException("No vacant space available for " + wheelCount + "-wheeled vehicles.");
        }

        ParkingSpace chosenSpace = availableSpaces.get(0);
        chosenSpace.setIsOccupied(true);
        chosenSpace.setOccupiedByVehicleLicensePlate(licensePlate);
        parkingSpaceRepository.save(chosenSpace);

        Vehicle vehicle = existingVehicle.orElse(new Vehicle(licensePlate, wheelCount));
        vehicle.setWheelCount(wheelCount);
        vehicle.setParkedInSpaceId(chosenSpace.getId());
        vehicleRepository.save(vehicle);
    }

    @Transactional
    public void unparkVehicle(String licensePlate) {
        Vehicle vehicle = vehicleRepository.findByLicensePlate(licensePlate)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Vehicle with license plate " + licensePlate + " not found."));

        if (vehicle.getParkedInSpaceId() == null) {
            throw new ParkingException("Vehicle with license plate " + licensePlate + " is not parked.");
        }

        ParkingSpace occupiedSpace = parkingSpaceRepository.findById(vehicle.getParkedInSpaceId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Parking space " + vehicle.getParkedInSpaceId() + " not found for vehicle " + licensePlate + "."));

        if (!occupiedSpace.getIsOccupied() ||
                !licensePlate.equals(occupiedSpace.getOccupiedByVehicleLicensePlate())) {
            throw new ParkingException("Parking space " + occupiedSpace.getId() +
                    " is not occupied by vehicle " + licensePlate + ".");
        }

        occupiedSpace.setIsOccupied(false);
        occupiedSpace.setOccupiedByVehicleLicensePlate(null);
        parkingSpaceRepository.save(occupiedSpace);

        vehicle.setParkedInSpaceId(null);
        vehicleRepository.save(vehicle);
    }
}