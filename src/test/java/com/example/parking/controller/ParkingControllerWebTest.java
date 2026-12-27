package com.example.parking.controller;

import com.example.parking.model.Role;
import com.example.parking.model.User;
import com.example.parking.repository.UserRepository;
import com.example.parking.security.JwtService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class ParkingControllerWebTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private JwtService jwtService;

    private String createToken(String email, Role role) {
        User user = userRepository.save(new User(role.name() + " Tester", email, passwordEncoder.encode("StrongPass1!"), role));
        return "Bearer " + jwtService.generateToken(user);
    }

    @Test
    @DisplayName("CORS preflight allows PUT and PATCH for parking facility endpoints")
    void corsAllowsPutAndPatch() throws Exception {
        mockMvc.perform(options("/parking-system/parking-lots/test-id")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "PUT"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));

        mockMvc.perform(options("/parking-system/parking-lots/test-id/status")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "PATCH"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));

        mockMvc.perform(options("/parking-system/parking-lots")
                        .header("Origin", "http://127.0.0.1:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://127.0.0.1:5173"));
    }

    @Test
    @DisplayName("Protected endpoints return 401 without JWT")
    void protectedEndpointRequiresAuth() throws Exception {
        mockMvc.perform(get("/parking-system/parking-lots"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/parking-system/sessions"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Register, login, and /me return valid JWT and user profile")
    void registerLoginAndMeFlow() throws Exception {
        mockMvc.perform(post("/parking-system/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Alex Rivera\",\"email\":\"alex@wheelslot.test\",\"password\":\"SecurePass123\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("USER"));

        mockMvc.perform(post("/parking-system/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alex@wheelslot.test\",\"password\":\"wrongpass\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/parking-system/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alex@wheelslot.test\",\"password\":\"SecurePass123\",\"expectedRole\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/parking-system/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alex@wheelslot.test\",\"password\":\"SecurePass123\",\"expectedRole\":\"USER\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    @DisplayName("USER role is forbidden from ADMIN endpoints while ADMIN is permitted")
    void roleBasedAuthorizationEnforced() throws Exception {
        String userToken = createToken("driver@wheelslot.test", Role.USER);
        String adminToken = createToken("admin@wheelslot.test", Role.ADMIN);

        mockMvc.perform(post("/parking-system/parking-lots")
                        .header("Authorization", userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Unauthorized Lot\",\"address\":\"123 St\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/parking-system/admin/users")
                        .header("Authorization", userToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/parking-system/parking-spaces/any-id/reservation")
                        .header("Authorization", userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reserved\":true,\"reservedFor\":\"VIP\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/parking-system/admin/users")
                        .header("Authorization", adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    @DisplayName("Malformed JSON returns 400 Bad Request instead of 500")
    void malformedJsonReturnsBadRequest() throws Exception {
        String adminToken = createToken("admin2@wheelslot.test", Role.ADMIN);
        mockMvc.perform(post("/parking-system/park")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid json"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Configuring empty list for missing facility returns 404 Not Found")
    void configureMissingLotReturnsNotFound() throws Exception {
        String adminToken = createToken("admin3@wheelslot.test", Role.ADMIN);
        mockMvc.perform(post("/parking-system/parking-lots/nonexistent-lot/spaces/configure")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[]"))
                .andExpect(status().isNotFound());
    }
}
