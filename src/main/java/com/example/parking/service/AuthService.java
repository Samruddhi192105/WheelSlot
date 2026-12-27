package com.example.parking.service;

import com.example.parking.controller.dto.AuthResponse;
import com.example.parking.controller.dto.ChangePasswordRequest;
import com.example.parking.controller.dto.LoginRequest;
import com.example.parking.controller.dto.RegisterRequest;
import com.example.parking.controller.dto.UserResponse;
import com.example.parking.exception.ParkingException;
import com.example.parking.exception.ResourceNotFoundException;
import com.example.parking.model.Role;
import com.example.parking.model.User;
import com.example.parking.repository.UserRepository;
import com.example.parking.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;

@Service
public class AuthService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (request == null) throw new ParkingException("Registration details are required.");
        String name = request.fullName() == null ? "" : request.fullName().trim();
        String email = request.email() == null ? "" : request.email().trim().toLowerCase();
        String password = request.password() == null ? "" : request.password();

        if (name.length() < 2) throw new ParkingException("Full name must be at least 2 characters.");
        if (!EMAIL_PATTERN.matcher(email).matches()) throw new ParkingException("Please enter a valid email address.");
        if (password.length() < 8) throw new ParkingException("Password must be at least 8 characters long.");
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ParkingException("An account with this email already exists.");
        }

        User user = new User(name, email, passwordEncoder.encode(password), Role.USER);
        user = userRepository.save(user);
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, jwtService.getExpirationMs(), toResponse(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        if (request == null || request.email() == null || request.email().isBlank()) {
            throw new ParkingException("Email address is required.");
        }
        if (request.password() == null || request.password().isEmpty()) {
            throw new ParkingException("Password is required.");
        }
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ParkingException("Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ParkingException("Invalid email or password.");
        }
        if (!user.isActive()) {
            throw new ParkingException("This account has been deactivated. Contact an administrator.");
        }
        if (request.expectedRole() != null && !request.expectedRole().isBlank()) {
            String expected = request.expectedRole().trim().toUpperCase();
            if (!expected.equals(user.getRole().name())) {
                String correctPortal = user.getRole() == Role.ADMIN ? "Admin" : "User";
                throw new ParkingException("This account does not have " + expected + " access. Please switch to the " + correctPortal + " tab.");
            }
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, jwtService.getExpirationMs(), toResponse(user));
    }

    @Transactional
    public void changePassword(User currentUser, ChangePasswordRequest request) {
        if (request == null || request.currentPassword() == null || request.currentPassword().isEmpty()) {
            throw new ParkingException("Current password is required.");
        }
        if (request.newPassword() == null || request.newPassword().length() < 8) {
            throw new ParkingException("New password must be at least 8 characters long.");
        }
        User managed = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        if (!passwordEncoder.matches(request.currentPassword(), managed.getPasswordHash())) {
            throw new ParkingException("Current password is incorrect.");
        }
        managed.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(managed);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(User::getCreatedAt).reversed())
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public UserResponse updateUserRole(String userId, String roleValue, User actor) {
        Role newRole;
        try {
            newRole = Role.valueOf(roleValue.trim().toUpperCase());
        } catch (Exception ex) {
            throw new ParkingException("Invalid role. Allowed values are ADMIN and USER.");
        }
        if (actor.getId().equals(userId) && newRole != Role.ADMIN) {
            throw new ParkingException("You cannot demote your own administrator account.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " not found."));
        user.setRole(newRole);
        return toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUserStatus(String userId, boolean active, User actor) {
        if (actor.getId().equals(userId) && !active) {
            throw new ParkingException("You cannot deactivate your own account.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " not found."));
        user.setActive(active);
        return toResponse(userRepository.save(user));
    }

    public UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name(),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
