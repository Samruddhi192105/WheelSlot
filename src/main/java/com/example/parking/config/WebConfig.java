package com.example.parking.config;

import org.springframework.context.annotation.Configuration;

@Configuration
public class WebConfig {
    // CORS is configured in SecurityConfig#corsConfigurationSource so Spring Security handles preflight uniformly.
}
