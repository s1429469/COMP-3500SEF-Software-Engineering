package com.mu88.backend.business.service;

public class BusinessFailure extends RuntimeException {
    private final int status;

    public BusinessFailure(int status, String message) {
        super(message);
        this.status = status;
    }

    public int status() {
        return status;
    }

    public static void require(boolean condition, String message) {
        if (!condition) {
            throw new BusinessFailure(409, message);
        }
    }
}
