package com.example.parking.service;

import com.example.parking.controller.dto.ParkingConfigurationRequest;
import com.example.parking.controller.dto.ParkingLotRequest;
import com.example.parking.controller.dto.ParkingLotResponse;
import com.example.parking.controller.dto.ParkingSessionResponse;
import com.example.parking.controller.dto.ParkingSpaceResponse;
import com.example.parking.controller.dto.VehicleRequest;
import com.example.parking.controller.dto.VehicleResponse;
import com.example.parking.controller.dto.ParkingResult;
import com.example.parking.exception.ForbiddenException;
import com.example.parking.exception.ParkingException;
import com.example.parking.exception.ResourceNotFoundException;
import com.example.parking.model.ParkingSession;
import com.example.parking.model.ParkingSpace;
import com.example.parking.model.ParkingLot;
import com.example.parking.model.Role;
import com.example.parking.model.User;
import com.example.parking.model.Vehicle;
import com.example.parking.repository.ParkingSessionRepository;
import com.example.parking.repository.ParkingSpaceRepository;
import com.example.parking.repository.ParkingLotRepository;
import com.example.parking.repository.VehicleRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ParkingService {

    private static final Comparator<ParkingSpace> SLOT_ORDER_COMPARATOR = Comparator
            .comparing((ParkingSpace space) -> space.getParkingLot() != null ? space.getParkingLot().getId() : "")
            .thenComparingInt(ParkingSpace::getWheelCategory)
            .thenComparingInt(space -> extractSlotIndex(space.getSlotNumber()))
            .thenComparing(space -> space.getSlotNumber() != null ? space.getSlotNumber() : "");

    private final ParkingSpaceRepository parkingSpaceRepository;
    private final VehicleRepository vehicleRepository;
    private final ParkingLotRepository parkingLotRepository;
    private final ParkingSessionRepository parkingSessionRepository;
    private final TransactionTemplate transactionTemplate;

    public ParkingService(ParkingSpaceRepository parkingSpaceRepository, VehicleRepository vehicleRepository,
                          ParkingLotRepository parkingLotRepository, ParkingSessionRepository parkingSessionRepository,
                          PlatformTransactionManager transactionManager) {
        this.parkingSpaceRepository = parkingSpaceRepository;
        this.vehicleRepository = vehicleRepository;
        this.parkingLotRepository = parkingLotRepository;
        this.parkingSessionRepository = parkingSessionRepository;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @PostConstruct
    public void migrateExistingSpacesToDefaultLot() {
        transactionTemplate.executeWithoutResult(status -> {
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

            List<ParkingSpace> allSpaces = parkingSpaceRepository.findAll();
            Set<String> usedSlots = new HashSet<>();
            for (ParkingSpace space : allSpaces) {
                ParkingLot lot = space.getParkingLot() != null ? space.getParkingLot() : defaultLot;
                if (space.getSlotNumber() != null && !space.getSlotNumber().isBlank()) {
                    usedSlots.add(slotKey(lot.getId(), space.getSlotNumber()));
                }
            }

            for (ParkingSpace space : allSpaces) {
                boolean changed = false;
                if (space.getParkingLot() == null) {
                    space.setParkingLot(defaultLot);
                    changed = true;
                }
                if (space.getSlotNumber() == null || space.getSlotNumber().isBlank()) {
                    String lotId = space.getParkingLot().getId();
                    String nextSlot = nextAvailableSlotNumber(slotPrefix(space.getWheelCategory()), lotId, usedSlots);
                    space.setSlotNumber(nextSlot);
                    usedSlots.add(slotKey(lotId, nextSlot));
                    changed = true;
                }
                if (changed) {
                    parkingSpaceRepository.save(space);
                }
            }
        });
    }

    @Transactional
    public ParkingLotResponse createParkingLot(ParkingLotRequest request) {
        validateLotRequest(request);
        ParkingLot lot = applyLotRequest(new ParkingLot(), request);
        lot = parkingLotRepository.save(lot);
        return toLotResponse(lot);
    }

    @Transactional(readOnly = true)
    public List<ParkingLotResponse> getParkingLots() {
        return parkingLotRepository.findAll().stream()
                .sorted(Comparator
                        .comparing(ParkingLot::getCreatedAt)
                        .thenComparing(ParkingLot::getName, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(ParkingLot::getId))
                .map(this::toLotResponse)
                .toList();
    }

    @Transactional(readOnly = true)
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
        long available = parkingSpaceRepository.countByParkingLotIdAndIsOccupiedFalseAndReservedFalse(lot.getId());
        return new ParkingLotResponse(lot.getId(), lot.getName(), lot.getDescription(), lot.getAddress(),
                lot.getCity(), lot.getState(), lot.getPostalCode(), lot.getLatitude(), lot.getLongitude(),
                lot.getContactNumber(), lot.getOpeningTime(), lot.getClosingTime(), lot.isActive(),
                lot.getCreatedAt(), total, available);
    }

    @Transactional
    public void configureParkingSpaces(List<ParkingConfigurationRequest> configurations) {
        if (configurations == null) {
            throw new ParkingException("Parking configuration list is required.");
        }
        for (ParkingConfigurationRequest config : configurations) {
            if (config == null) {
                throw new ParkingException("Parking configuration entry cannot be null.");
            }
            int wheelCategory = config.wheelCategory();
            int count = config.count();
            validateWheelCategory(wheelCategory);
            if (count < 0) throw new ParkingException("Parking capacity cannot be negative.");

            ParkingLot lot = (config.parkingLotId() == null || config.parkingLotId().isBlank())
                    ? getDefaultLot()
                    : getLot(config.parkingLotId());
            if (!lot.isActive()) throw new ParkingException("Selected parking facility is inactive.");

            List<ParkingSpace> lotSpaces = parkingSpaceRepository.findByParkingLotId(lot.getId());
            List<ParkingSpace> categorySpaces = lotSpaces.stream()
                    .filter(space -> space.getWheelCategory() == wheelCategory)
                    .collect(Collectors.toList());
            long protectedCount = categorySpaces.stream()
                    .filter(space -> space.getIsOccupied() || space.isReserved())
                    .count();

            if (count < protectedCount) {
                throw new ParkingException("Cannot reduce parking spaces for category " + wheelCategory + ". " +
                        "There are " + protectedCount + " occupied or reserved spaces, but requested count is " + count + ".");
            }

            int removeCount = categorySpaces.size() - count;
            if (removeCount > 0) {
                List<ParkingSpace> removableSpaces = categorySpaces.stream()
                        .filter(space -> !space.getIsOccupied() && !space.isReserved())
                        .sorted(SLOT_ORDER_COMPARATOR.reversed())
                        .limit(removeCount)
                        .toList();
                if (removableSpaces.size() < removeCount) {
                    throw new ParkingException("Cannot reduce parking spaces below occupied or reserved capacity.");
                }
                parkingSpaceRepository.deleteAll(removableSpaces);
                parkingSpaceRepository.flush();
                lotSpaces = parkingSpaceRepository.findByParkingLotId(lot.getId());
            }

            long existingCount = lotSpaces.stream()
                    .filter(space -> space.getWheelCategory() == wheelCategory)
                    .count();
            if (existingCount < count) {
                Set<String> usedSlots = lotSpaces.stream()
                        .map(ParkingSpace::getSlotNumber)
                        .filter(slot -> slot != null && !slot.isBlank())
                        .map(slot -> slotKey(lot.getId(), slot))
                        .collect(Collectors.toCollection(HashSet::new));
                char prefix = slotPrefix(wheelCategory);
                int toAdd = (int) (count - existingCount);
                for (int i = 0; i < toAdd; i++) {
                    String slotNumber = nextAvailableSlotNumber(prefix, lot.getId(), usedSlots);
                    usedSlots.add(slotKey(lot.getId(), slotNumber));
                    ParkingSpace space = new ParkingSpace(lot, wheelCategory, slotNumber);
                    parkingSpaceRepository.save(space);
                }
            }
        }
    }

    @Transactional
    public ParkingSpaceResponse updateSlotReservation(String spaceId, boolean reserved, String reservedFor, User actor) {
        ParkingSpace space = parkingSpaceRepository.findById(spaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Parking space " + spaceId + " not found."));
        if (reserved && space.getIsOccupied()) {
            throw new ParkingException("Cannot reserve slot " + space.getSlotNumber() + " while it is occupied.");
        }
        space.setReserved(reserved);
        if (reserved) {
            space.setReservedFor(reservedFor != null && !reservedFor.isBlank() ? reservedFor.trim() : "Reserved");
            space.setReservedByUserId(actor != null ? actor.getId() : null);
        } else {
            space.setReservedFor(null);
            space.setReservedByUserId(null);
        }
        return toSpaceResponse(parkingSpaceRepository.save(space), null);
    }

    private ParkingLot getDefaultLot() {
        return parkingLotRepository.findAll().stream()
                .sorted(Comparator
                        .comparing(ParkingLot::getCreatedAt)
                        .thenComparing(ParkingLot::getId))
                .findFirst()
                .orElseThrow(() -> new ParkingException("No parking facility has been configured."));
    }

    private void validateWheelCategory(int wheelCount) {
        if (wheelCount != 2 && wheelCount != 3 && wheelCount != 4) {
            throw new ParkingException("Unsupported wheel count. Supported categories are 2, 3, and 4 wheels.");
        }
    }

    @Transactional(readOnly = true)
    public Map<Integer, Long> getVacantSpaces() {
        return parkingSpaceRepository.findAll().stream()
                .filter(space -> !space.getIsOccupied() && !space.isReserved())
                .collect(Collectors.groupingBy(ParkingSpace::getWheelCategory, Collectors.counting()));
    }

    @Transactional(readOnly = true)
    public Map<Integer, Long> getVacantSpaces(String parkingLotId) {
        ParkingLot lot = getLot(parkingLotId);
        return parkingSpaceRepository.findByParkingLotId(lot.getId()).stream()
                .filter(space -> !space.getIsOccupied() && !space.isReserved())
                .collect(Collectors.groupingBy(ParkingSpace::getWheelCategory, Collectors.counting()));
    }

    @Transactional(readOnly = true)
    public List<ParkingSpaceResponse> getAllParkingSpaces() {
        Map<String, OffsetDateTime> activeEntryTimes = loadActiveEntryTimes();
        return parkingSpaceRepository.findAll().stream()
                .sorted(SLOT_ORDER_COMPARATOR)
                .map(space -> toSpaceResponse(space, activeEntryTimes.get(space.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ParkingSpaceResponse> getParkingLotSpaces(String parkingLotId) {
        ParkingLot lot = getLot(parkingLotId);
        Map<String, OffsetDateTime> activeEntryTimes = loadActiveEntryTimes();
        return parkingSpaceRepository.findByParkingLotId(lot.getId()).stream()
                .sorted(SLOT_ORDER_COMPARATOR)
                .map(space -> toSpaceResponse(space, activeEntryTimes.get(space.getId())))
                .toList();
    }

    private Map<String, OffsetDateTime> loadActiveEntryTimes() {
        Map<String, OffsetDateTime> map = new HashMap<>();
        for (ParkingSession session : parkingSessionRepository.findAllByOrderByEntryTimeDesc()) {
            if (session.getStatus() == ParkingSession.Status.ACTIVE) {
                map.putIfAbsent(session.getParkingSpaceId(), session.getEntryTime());
            }
        }
        return map;
    }

    private ParkingSpaceResponse toSpaceResponse(ParkingSpace space, OffsetDateTime entryTime) {
        return new ParkingSpaceResponse(
                space.getId(),
                space.getSlotNumber() != null ? space.getSlotNumber() : space.getId(),
                space.getWheelCategory(),
                space.getIsOccupied(),
                space.getOccupiedByVehicleLicensePlate(),
                space.getParkingLot() != null ? space.getParkingLot().getId() : null,
                space.getParkingLot() != null ? space.getParkingLot().getName() : null,
                space.isReserved(),
                space.getReservedFor(),
                entryTime
        );
    }

    @Transactional(readOnly = true)
    public List<VehicleResponse> getAllVehicles() {
        return getVehiclesForUser(null);
    }

    @Transactional(readOnly = true)
    public List<VehicleResponse> getVehiclesForUser(User user) {
        Map<String, ParkingSpace> spaceById = parkingSpaceRepository.findAll().stream()
                .collect(Collectors.toMap(ParkingSpace::getId, s -> s));
        boolean restrictToOwner = user != null && user.getRole() != Role.ADMIN;

        return vehicleRepository.findAll().stream()
                .filter(v -> !restrictToOwner || user.getId().equals(v.getOwnerId()))
                .sorted(Comparator.comparing(Vehicle::getLicensePlate, String.CASE_INSENSITIVE_ORDER))
                .map(vehicle -> toVehicleResponse(vehicle, spaceById.get(vehicle.getParkedInSpaceId())))
                .toList();
    }

    @Transactional
    public VehicleResponse registerVehicle(VehicleRequest request, User actor) {
        if (request == null) throw new ParkingException("Vehicle details are required.");
        String licensePlate = normalizeLicensePlate(request.licensePlate());
        validateWheelCategory(request.wheelCount());

        Optional<Vehicle> existing = vehicleRepository.findByLicensePlate(licensePlate);
        if (existing.isPresent()) {
            throw new ParkingException("Vehicle " + licensePlate + " is already registered.");
        }

        Vehicle vehicle = new Vehicle(licensePlate, request.wheelCount());
        if (actor != null) {
            vehicle.setOwnerId(actor.getId());
        }
        vehicle = vehicleRepository.save(vehicle);
        return toVehicleResponse(vehicle, null);
    }

    @Transactional
    public void deleteVehicle(String licensePlate, User actor) {
        String normalized = normalizeLicensePlate(licensePlate);
        Vehicle vehicle = vehicleRepository.findByLicensePlate(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle " + normalized + " not found."));
        if (actor != null && actor.getRole() != Role.ADMIN && !actor.getId().equals(vehicle.getOwnerId())) {
            throw new ForbiddenException("You can only remove vehicles registered to your account.");
        }
        if (vehicle.getParkedInSpaceId() != null) {
            throw new ParkingException("Cannot delete " + normalized + " while it is currently parked. Release it first.");
        }
        vehicleRepository.delete(vehicle);
    }

    private VehicleResponse toVehicleResponse(Vehicle vehicle, ParkingSpace space) {
        return new VehicleResponse(
                vehicle.getLicensePlate(),
                vehicle.getWheelCount(),
                vehicle.getParkedInSpaceId(),
                vehicle.getOwnerId(),
                space != null ? space.getSlotNumber() : null,
                space != null && space.getParkingLot() != null ? space.getParkingLot().getId() : null,
                space != null && space.getParkingLot() != null ? space.getParkingLot().getName() : null
        );
    }

    @Transactional(readOnly = true)
    public List<ParkingSessionResponse> getSessionsForUser(User user) {
        List<ParkingSession> sessions = (user != null && user.getRole() != Role.ADMIN)
                ? parkingSessionRepository.findByOwnerIdOrderByEntryTimeDesc(user.getId())
                : parkingSessionRepository.findAllByOrderByEntryTimeDesc();

        return sessions.stream()
                .map(s -> new ParkingSessionResponse(
                        s.getId(),
                        s.getLicensePlate(),
                        s.getWheelCount(),
                        s.getParkingLotId(),
                        s.getParkingLotName(),
                        s.getParkingSpaceId(),
                        s.getSlotNumber(),
                        s.getOwnerId(),
                        s.getAllocatedBy(),
                        s.getEntryTime(),
                        s.getExitTime(),
                        s.getStatus().name()
                ))
                .toList();
    }

    @Transactional
    public ParkingResult parkVehicle(String licensePlate, int wheelCount, String parkingLotId) {
        return parkVehicle(licensePlate, wheelCount, parkingLotId, null, null);
    }

    @Transactional
    public ParkingResult parkVehicle(String licensePlate, int wheelCount, String parkingLotId, User actor, String preferredSpaceId) {
        licensePlate = normalizeLicensePlate(licensePlate);
        validateWheelCategory(wheelCount);
        if (parkingLotId == null || parkingLotId.isBlank()) {
            throw new ParkingException("Selected parking facility is required.");
        }
        ParkingLot lot = getLot(parkingLotId);
        if (!lot.isActive()) {
            throw new ParkingException("Selected parking facility is inactive.");
        }

        Optional<Vehicle> existingVehicle = vehicleRepository.findByLicensePlate(licensePlate);
        if (existingVehicle.isPresent()) {
            Vehicle existing = existingVehicle.get();
            if (actor != null && actor.getRole() != Role.ADMIN
                    && existing.getOwnerId() != null
                    && !actor.getId().equals(existing.getOwnerId())) {
                throw new ForbiddenException("Vehicle " + licensePlate + " is registered to another account.");
            }
            if (existing.getParkedInSpaceId() != null) {
                throw new ParkingException("Vehicle with license plate " + licensePlate + " is already parked.");
            }
        }

        ParkingSpace chosenSpace;
        if (preferredSpaceId != null && !preferredSpaceId.isBlank()) {
            ParkingSpace requested = parkingSpaceRepository.findById(preferredSpaceId)
                    .orElseThrow(() -> new ResourceNotFoundException("Parking slot " + preferredSpaceId + " not found."));
            if (requested.getParkingLot() == null || !lot.getId().equals(requested.getParkingLot().getId())) {
                throw new ParkingException("Selected slot does not belong to the chosen facility.");
            }
            if (requested.getWheelCategory() != wheelCount) {
                throw new ParkingException("Selected slot is for " + requested.getWheelCategory() + "-wheelers, not " + wheelCount + "-wheelers.");
            }
            if (requested.getIsOccupied()) {
                throw new ParkingException("Slot " + requested.getSlotNumber() + " is already occupied.");
            }
            if (requested.isReserved() && (actor == null || actor.getRole() != Role.ADMIN)) {
                throw new ParkingException("Slot " + requested.getSlotNumber() + " is reserved by administration.");
            }
            chosenSpace = requested;
        } else {
            List<ParkingSpace> availableSpaces =
                    parkingSpaceRepository.findVacantForAllocation(lot.getId(), wheelCount);

            if (availableSpaces.isEmpty()) {
                long configuredCount = parkingSpaceRepository.countByParkingLotIdAndWheelCategory(lot.getId(), wheelCount);
                if (configuredCount == 0) {
                    throw new ParkingException("No parking spaces have been configured for " + wheelCount + "-wheelers at this facility.");
                }
                throw new ParkingException("All " + wheelCount + "-wheeler parking spaces are currently occupied or reserved.");
            }

            chosenSpace = availableSpaces.stream()
                    .min(SLOT_ORDER_COMPARATOR)
                    .orElseThrow();
        }

        if (chosenSpace.getParkingLot() == null || !lot.getId().equals(chosenSpace.getParkingLot().getId())) {
            throw new ParkingException("Selected parking space does not belong to the selected facility.");
        }
        chosenSpace.setIsOccupied(true);
        chosenSpace.setReserved(false);
        chosenSpace.setReservedFor(null);
        chosenSpace.setReservedByUserId(null);
        chosenSpace.setOccupiedByVehicleLicensePlate(licensePlate);
        parkingSpaceRepository.save(chosenSpace);

        Vehicle vehicle = existingVehicle.orElse(new Vehicle(licensePlate, wheelCount));
        vehicle.setWheelCount(wheelCount);
        if (vehicle.getOwnerId() == null && actor != null) {
            vehicle.setOwnerId(actor.getId());
        }
        vehicle.setParkedInSpaceId(chosenSpace.getId());
        vehicleRepository.save(vehicle);

        ParkingSession session = new ParkingSession();
        session.setLicensePlate(licensePlate);
        session.setWheelCount(wheelCount);
        session.setParkingLotId(lot.getId());
        session.setParkingLotName(lot.getName());
        session.setParkingSpaceId(chosenSpace.getId());
        session.setSlotNumber(chosenSpace.getSlotNumber());
        session.setOwnerId(vehicle.getOwnerId());
        session.setAllocatedBy(actor != null ? actor.getFullName() : "System");
        session.setEntryTime(OffsetDateTime.now());
        session.setStatus(ParkingSession.Status.ACTIVE);
        parkingSessionRepository.save(session);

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
        unparkVehicle(licensePlate, null);
    }

    @Transactional
    public void unparkVehicle(String licensePlate, User actor) {
        String normalizedPlate = normalizeLicensePlate(licensePlate);
        Vehicle vehicle = vehicleRepository.findByLicensePlate(normalizedPlate)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Vehicle with license plate " + normalizedPlate + " not found."));

        if (actor != null && actor.getRole() != Role.ADMIN
                && vehicle.getOwnerId() != null
                && !actor.getId().equals(vehicle.getOwnerId())) {
            throw new ForbiddenException("You can only release vehicles registered to your account.");
        }

        if (vehicle.getParkedInSpaceId() == null) {
            throw new ParkingException("Vehicle with license plate " + normalizedPlate + " is not parked.");
        }

        ParkingSpace occupiedSpace = parkingSpaceRepository.findById(vehicle.getParkedInSpaceId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Parking space " + vehicle.getParkedInSpaceId() + " not found for vehicle " + normalizedPlate + "."));

        if (!occupiedSpace.getIsOccupied() ||
                !normalizedPlate.equals(occupiedSpace.getOccupiedByVehicleLicensePlate())) {
            throw new ParkingException("Parking space " + occupiedSpace.getId() +
                    " is not occupied by vehicle " + normalizedPlate + ".");
        }

        occupiedSpace.setIsOccupied(false);
        occupiedSpace.setOccupiedByVehicleLicensePlate(null);
        parkingSpaceRepository.save(occupiedSpace);

        vehicle.setParkedInSpaceId(null);
        vehicleRepository.save(vehicle);

        parkingSessionRepository
                .findFirstByLicensePlateAndStatusOrderByEntryTimeDesc(normalizedPlate, ParkingSession.Status.ACTIVE)
                .ifPresent(session -> {
                    session.setExitTime(OffsetDateTime.now());
                    session.setStatus(ParkingSession.Status.COMPLETED);
                    parkingSessionRepository.save(session);
                });
    }

    private String normalizeLicensePlate(String licensePlate) {
        if (licensePlate == null || licensePlate.trim().isEmpty()) {
            throw new ParkingException("Vehicle registration number is required.");
        }
        return licensePlate.trim().toUpperCase();
    }

    private char slotPrefix(int wheelCategory) {
        return wheelCategory == 2 ? 'A' : wheelCategory == 3 ? 'B' : 'C';
    }

    private String slotKey(String lotId, String slotNumber) {
        return lotId + "::" + slotNumber;
    }

    private String nextAvailableSlotNumber(char prefix, String lotId, Set<String> usedSlots) {
        int index = 1;
        while (true) {
            String candidate = prefix + "-" + String.format("%02d", index);
            if (!usedSlots.contains(slotKey(lotId, candidate))) {
                return candidate;
            }
            index++;
        }
    }

    private static int extractSlotIndex(String slotNumber) {
        if (slotNumber == null) {
            return Integer.MAX_VALUE;
        }
        int dash = slotNumber.lastIndexOf('-');
        if (dash >= 0 && dash < slotNumber.length() - 1) {
            try {
                return Integer.parseInt(slotNumber.substring(dash + 1));
            } catch (NumberFormatException ignored) {
                return Integer.MAX_VALUE;
            }
        }
        return Integer.MAX_VALUE;
    }
}