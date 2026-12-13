package com.example.parking.service;

import com.example.parking.controller.dto.ParkingConfigurationRequest;
import com.example.parking.controller.dto.ParkingLotRequest;
import com.example.parking.controller.dto.ParkingLotResponse;
import com.example.parking.controller.dto.ParkingSpaceResponse;
import com.example.parking.controller.dto.VehicleResponse;
import com.example.parking.controller.dto.ParkingResult;
import com.example.parking.exception.ParkingException;
import com.example.parking.exception.ResourceNotFoundException;
import com.example.parking.model.ParkingSpace;
import com.example.parking.model.ParkingLot;
import com.example.parking.model.Vehicle;
import com.example.parking.repository.ParkingSpaceRepository;
import com.example.parking.repository.ParkingLotRepository;
import com.example.parking.repository.VehicleRepository;
import jakarta.transaction.Transactional;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.ArrayList;

@Service
public class ParkingService {

    private final ParkingSpaceRepository parkingSpaceRepository;
    private final VehicleRepository vehicleRepository;
    private final ParkingLotRepository parkingLotRepository;

    public ParkingService(ParkingSpaceRepository parkingSpaceRepository, VehicleRepository vehicleRepository,
                          ParkingLotRepository parkingLotRepository) {
        this.parkingSpaceRepository = parkingSpaceRepository;
        this.vehicleRepository = vehicleRepository;
        this.parkingLotRepository = parkingLotRepository;
    }

    @PostConstruct
    @Transactional
    public void migrateExistingSpacesToDefaultLot() {
        List<ParkingLot> lots = parkingLotRepository.findAll();
        ParkingLot defaultLot;
        if (lots.isEmpty()) {
            defaultLot = new ParkingLot();
            defaultLot.setName("Default Parking Facility");
            defaultLot.setDescription("Automatically created for existing parking spaces");
            defaultLot.setAddress("Default facility");
            defaultLot.setActive(true);
            defaultLot = parkingLotRepository.save(defaultLot);
        } else {
            defaultLot = lots.get(0);
        }

        for (ParkingSpace space : parkingSpaceRepository.findAll()) {
            if (space.getParkingLot() == null) space.setParkingLot(defaultLot);
            if (space.getSlotNumber() == null || space.getSlotNumber().isBlank()) {
                char prefix = space.getWheelCategory() == 2 ? 'A' : space.getWheelCategory() == 3 ? 'B' : 'C';
                long index = parkingSpaceRepository.findByParkingLotId(defaultLot.getId()).stream()
                        .filter(s -> s.getWheelCategory() == space.getWheelCategory()
                                && s.getSlotNumber() != null && s.getSlotNumber().startsWith(prefix + "-"))
                        .count();
                space.setSlotNumber(prefix + "-" + String.format("%02d", index));
            }
            parkingSpaceRepository.save(space);
        }
    }

    public ParkingLotResponse createParkingLot(ParkingLotRequest request) {
        validateLotRequest(request);
        ParkingLot lot = applyLotRequest(new ParkingLot(), request);
        lot = parkingLotRepository.save(lot);
        return toLotResponse(lot);
    }

    public List<ParkingLotResponse> getParkingLots() {
        return parkingLotRepository.findAll().stream().map(this::toLotResponse).toList();
    }

    public ParkingLotResponse getParkingLot(String id) {
        return toLotResponse(getLot(id));
    }

    @Transactional
    public ParkingLotResponse updateParkingLot(String id, ParkingLotRequest request) {
        validateLotRequest(request);
        return toLotResponse(parkingLotRepository.save(applyLotRequest(getLot(id), request)));
    }

    @Transactional
    public ParkingLotResponse updateParkingLotStatus(String id, boolean active) {
        ParkingLot lot = getLot(id);
        lot.setActive(active);
        return toLotResponse(parkingLotRepository.save(lot));
    }

    private ParkingLot getLot(String id) {
        return parkingLotRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parking facility " + id + " not found."));
    }

    private void validateLotRequest(ParkingLotRequest request) {
        if (request == null || request.name() == null || request.name().isBlank())
            throw new ParkingException("Parking facility name is required.");
        if (request.address() == null || request.address().isBlank())
            throw new ParkingException("Parking facility address is required.");
        if (request.latitude() != null && (request.latitude() < -90 || request.latitude() > 90))
            throw new ParkingException("Latitude must be between -90 and 90.");
        if (request.longitude() != null && (request.longitude() < -180 || request.longitude() > 180))
            throw new ParkingException("Longitude must be between -180 and 180.");
    }

    private ParkingLot applyLotRequest(ParkingLot lot, ParkingLotRequest request) {
        lot.setName(request.name().trim());
        lot.setDescription(request.description());
        lot.setAddress(request.address().trim());
        lot.setCity(request.city());
        lot.setState(request.state());
        lot.setPostalCode(request.postalCode());
        lot.setLatitude(request.latitude());
        lot.setLongitude(request.longitude());
        lot.setContactNumber(request.contactNumber());
        lot.setOpeningTime(request.openingTime());
        lot.setClosingTime(request.closingTime());
        if (request.active() != null) lot.setActive(request.active());
        return lot;
    }

    private ParkingLotResponse toLotResponse(ParkingLot lot) {
        long total = parkingSpaceRepository.countByParkingLotId(lot.getId());
        long available = parkingSpaceRepository.countByParkingLotIdAndIsOccupiedFalse(lot.getId());
        return new ParkingLotResponse(lot.getId(), lot.getName(), lot.getDescription(), lot.getAddress(),
                lot.getCity(), lot.getState(), lot.getPostalCode(), lot.getLatitude(), lot.getLongitude(),
                lot.getContactNumber(), lot.getOpeningTime(), lot.getClosingTime(), lot.isActive(),
                lot.getCreatedAt(), total, available);
    }

    @Transactional
    public void configureParkingSpaces(List<ParkingConfigurationRequest> configurations) {
        for (ParkingConfigurationRequest config : configurations) {
            int wheelCategory = config.wheelCategory();
            int count = config.count();
            validateWheelCategory(wheelCategory);
            if (count < 0) throw new ParkingException("Parking capacity cannot be negative.");

            ParkingLot lot = config.parkingLotId() == null
                    ? getDefaultLot()
                    : getLot(config.parkingLotId());
            if (!lot.isActive()) throw new ParkingException("Selected parking facility is inactive.");

            List<ParkingSpace> categorySpaces = parkingSpaceRepository.findByParkingLotId(lot.getId()).stream()
                    .filter(space -> space.getWheelCategory() == wheelCategory)
                    .collect(Collectors.toList());
            long occupiedCount = categorySpaces.stream().filter(ParkingSpace::getIsOccupied).count();

            if (count < occupiedCount) {
                throw new ParkingException("Cannot reduce parking spaces for category " + wheelCategory + ". " +
                        "There are " + occupiedCount + " occupied spaces, but requested count is " + count + ".");
            }

            int removeCount = categorySpaces.size() - count;
            if (removeCount > 0) {
                List<ParkingSpace> vacantSpaces = categorySpaces.stream()
                        .filter(space -> !space.getIsOccupied())
                        .sorted((a, b) -> b.getSlotNumber().compareTo(a.getSlotNumber()))
                        .limit(removeCount)
                        .toList();
                if (vacantSpaces.size() < removeCount) {
                    throw new ParkingException("Cannot reduce parking spaces below occupied capacity.");
                }
                parkingSpaceRepository.deleteAll(vacantSpaces);
            }

            long existingCount = parkingSpaceRepository.countByParkingLotIdAndWheelCategory(lot.getId(), wheelCategory);
            char prefix = wheelCategory == 2 ? 'A' : wheelCategory == 3 ? 'B' : 'C';
            for (int i = (int) existingCount + 1; i <= count; i++) {
                ParkingSpace space = new ParkingSpace(lot, wheelCategory,
                        prefix + "-" + String.format("%02d", i));
                parkingSpaceRepository.save(space);
            }
        }
    }

    private ParkingLot getDefaultLot() {
        return parkingLotRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new ParkingException("No parking facility has been configured."));
    }

    private void validateWheelCategory(int wheelCount) {
        if (wheelCount != 2 && wheelCount != 3 && wheelCount != 4) {
            throw new ParkingException("Unsupported wheel count. Supported categories are 2, 3, and 4 wheels.");
        }
    }

    public Map<Integer, Long> getVacantSpaces() {
        return parkingSpaceRepository.findAll().stream()
                .filter(space -> !space.getIsOccupied())
                .collect(Collectors.groupingBy(ParkingSpace::getWheelCategory, Collectors.counting()));
    }

    public Map<Integer, Long> getVacantSpaces(String parkingLotId) {
        ParkingLot lot = getLot(parkingLotId);
        return parkingSpaceRepository.findByParkingLotId(lot.getId()).stream()
                .filter(space -> !space.getIsOccupied())
                .collect(Collectors.groupingBy(ParkingSpace::getWheelCategory, Collectors.counting()));
    }

    public List<ParkingSpaceResponse> getAllParkingSpaces() {
        return parkingSpaceRepository.findAll().stream()
                .map(space -> new ParkingSpaceResponse(
                        space.getId(),
                        space.getSlotNumber() != null ? space.getSlotNumber() : space.getId(),
                        space.getWheelCategory(),
                        space.getIsOccupied(),
                        space.getOccupiedByVehicleLicensePlate(),
                        space.getParkingLot() != null ? space.getParkingLot().getId() : null,
                        space.getParkingLot() != null ? space.getParkingLot().getName() : null
                ))
                .toList();
    }

    public List<ParkingSpaceResponse> getParkingLotSpaces(String parkingLotId) {
        ParkingLot lot = getLot(parkingLotId);
        return parkingSpaceRepository.findByParkingLotId(lot.getId()).stream()
                .map(space -> new ParkingSpaceResponse(space.getId(),
                        space.getSlotNumber() != null ? space.getSlotNumber() : space.getId(),
                        space.getWheelCategory(), space.getIsOccupied(),
                        space.getOccupiedByVehicleLicensePlate(), lot.getId(), lot.getName()))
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
    public ParkingResult parkVehicle(String licensePlate, int wheelCount, String parkingLotId) {
        if (licensePlate == null || licensePlate.trim().isEmpty()) {
            throw new ParkingException("Vehicle registration number is required.");
        }
        licensePlate = licensePlate.trim().toUpperCase();
        validateWheelCategory(wheelCount);
        if (parkingLotId == null || parkingLotId.isBlank()) {
            throw new ParkingException("Selected parking facility is required.");
        }
        ParkingLot lot = getLot(parkingLotId);
        if (!lot.isActive()) {
            throw new ParkingException("Selected parking facility is inactive.");
        }

        Optional<Vehicle> existingVehicle = vehicleRepository.findByLicensePlate(licensePlate);
        if (existingVehicle.isPresent() && existingVehicle.get().getParkedInSpaceId() != null) {
            throw new ParkingException("Vehicle with license plate " + licensePlate + " is already parked.");
        }

        List<ParkingSpace> availableSpaces =
                parkingSpaceRepository.findVacantForAllocation(lot.getId(), wheelCount);

        if (availableSpaces.isEmpty()) {
            long configuredCount = parkingSpaceRepository.countByParkingLotIdAndWheelCategory(lot.getId(), wheelCount);
            if (configuredCount == 0) {
                throw new ParkingException("No parking spaces have been configured for " + wheelCount + "-wheelers at this facility.");
            }
            throw new ParkingException("All " + wheelCount + "-wheeler parking spaces are currently occupied.");
        }

        ParkingSpace chosenSpace = availableSpaces.get(0);
        if (chosenSpace.getParkingLot() == null || !lot.getId().equals(chosenSpace.getParkingLot().getId())) {
            throw new ParkingException("Selected parking space does not belong to the selected facility.");
        }
        chosenSpace.setIsOccupied(true);
        chosenSpace.setOccupiedByVehicleLicensePlate(licensePlate);
        parkingSpaceRepository.save(chosenSpace);

        Vehicle vehicle = existingVehicle.orElse(new Vehicle(licensePlate, wheelCount));
        vehicle.setWheelCount(wheelCount);
        vehicle.setParkedInSpaceId(chosenSpace.getId());
        vehicleRepository.save(vehicle);
        return new ParkingResult(licensePlate, wheelCount,
                chosenSpace.getSlotNumber(), chosenSpace.getId(), lot.getId(), lot.getName(),
                "Vehicle parked successfully.");
    }

    @Transactional
    public ParkingResult parkVehicle(String licensePlate, int wheelCount) {
        return parkVehicle(licensePlate, wheelCount, getDefaultLot().getId());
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