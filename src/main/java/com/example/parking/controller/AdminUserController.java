package com.example.parking.controller;

import com.example.parking.controller.dto.UpdateUserRoleRequest;
import com.example.parking.controller.dto.UpdateUserStatusRequest;
import com.example.parking.controller.dto.UserResponse;
import com.example.parking.exception.ParkingException;
import com.example.parking.model.User;
import com.example.parking.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/parking-system/admin/users")
public class AdminUserController {

    private final AuthService authService;

    public AdminUserController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getUsers() {
        return ResponseEntity.ok(authService.getAllUsers());
    }

    @PatchMapping("/{id}/role")
    public ResponseEntity<UserResponse> updateRole(
            @PathVariable String id,
            @RequestBody UpdateUserRoleRequest request,
            @AuthenticationPrincipal User actor) {
        if (request == null || request.role() == null || request.role().isBlank()) {
            throw new ParkingException("Role value is required.");
        }
        return ResponseEntity.ok(authService.updateUserRole(id, request.role(), actor));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<UserResponse> updateStatus(
            @PathVariable String id,
            @RequestBody UpdateUserStatusRequest request,
            @AuthenticationPrincipal User actor) {
        if (request == null) {
            throw new ParkingException("Status request body is required.");
        }
        return ResponseEntity.ok(authService.updateUserStatus(id, request.active(), actor));
    }
}
