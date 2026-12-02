package com.mu88.backend.business.controller;

import com.mu88.backend.business.service.BusinessFailure;
import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class FailureAdvice {
    @ExceptionHandler(BusinessFailure.class)
    public ResponseEntity<?> business(BusinessFailure error) {
        return ResponseEntity.status(error.status()).body(Map.of("message",error.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> validation(MethodArgumentNotValidException error) {
        return ResponseEntity.badRequest().body(Map.of("message","Check required fields and input lengths"));
    }

    @ExceptionHandler({org.springframework.http.converter.HttpMessageNotReadableException.class,
            org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
    public ResponseEntity<?> malformed(Exception error) {
        return ResponseEntity.badRequest().body(Map.of("message","Invalid request format"));
    }

    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    public ResponseEntity<?> size(Exception error) {
        return ResponseEntity.status(413).body(Map.of("message","Image must be at most 2 MB"));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> conflict(DataIntegrityViolationException error) {
        return ResponseEntity.status(409).body(Map.of("message","Duplicate value or invalid related record"));
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<?> database(DataAccessException error) {
        Throwable cause = error.getMostSpecificCause();
        if (cause instanceof java.sql.SQLException sql) {
            org.slf4j.LoggerFactory.getLogger(getClass()).warn("Database request failed: code={}, state={}",
                    sql.getErrorCode(),sql.getSQLState());
        }
        return ResponseEntity.status(503).body(Map.of("message","Database temporarily unavailable"));
    }
}
