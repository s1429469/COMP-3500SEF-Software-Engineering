package com.mu88.backend.health.service;

import com.mu88.backend.health.repository.DatabaseHealthRepository;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;

@Service
public class DatabaseHealthService {

    private final DatabaseHealthRepository repository;

    public DatabaseHealthService(DatabaseHealthRepository repository) {
        this.repository = repository;
    }

    public boolean isConnected() {
        try {
            return repository.canQuery();
        } catch (DataAccessException exception) {
            // Do not expose connection strings or credentials to API clients.
            return false;
        }
    }
}
