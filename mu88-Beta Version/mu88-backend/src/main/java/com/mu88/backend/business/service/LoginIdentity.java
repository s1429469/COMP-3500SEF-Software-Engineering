package com.mu88.backend.business.service;

public record LoginIdentity(long userId, long customerId, long staffId, String role, String email) {
    public void roles(String... allowed) {
        for (String candidate : allowed) {
            if (candidate.equals(role)) {
                return;
            }
        }
        throw new BusinessFailure(403, "Permission denied");
    }
}
