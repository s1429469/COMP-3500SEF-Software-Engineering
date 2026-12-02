package com.mu88.backend.health.controller;

import com.mu88.backend.health.service.DatabaseHealthService;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final DatabaseHealthService databaseHealthService;

    public HealthController(DatabaseHealthService databaseHealthService) {
        this.databaseHealthService = databaseHealthService;
    }

    @GetMapping
    public Map<String, String> health() {
        return Map.of("status", "UP", "application", "mu88-backend");
    }

    @GetMapping("/database")
    public ResponseEntity<Map<String, String>> database() {
        boolean connected = databaseHealthService.isConnected();
        return ResponseEntity.status(connected ? 200 : 503)
                .body(Map.of("status", connected ? "UP" : "DOWN"));
    }
}
