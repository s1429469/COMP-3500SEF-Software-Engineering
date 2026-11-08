package com.mu88.backend.business.controller;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class InputModels {
    private InputModels() {}
    public record Email(@NotBlank @jakarta.validation.constraints.Email @Size(max=100) String email) {}
    public record Login(@NotBlank @jakarta.validation.constraints.Email String email,
                        @NotBlank @Size(max=128) String password, String language) {}
    public record Registration(@NotBlank @jakarta.validation.constraints.Email @Size(max=100) String email,
            @NotBlank @Size(min=6,max=6) String code, @NotBlank @Size(min=8,max=128) String password,
            @NotBlank @Size(max=50) String name, @NotBlank @Size(max=20) String studentId) {}
    public record Profile(@NotBlank @Size(max=50) String name, @Size(max=20) String phone,
                          @Pattern(regexp="en|zh-CN|zh-TW") @NotBlank String language) {}
    public record Password(@NotBlank String oldPassword, @NotBlank @Size(min=8,max=128) String newPassword) {}
    public record Tracking(@NotBlank @Size(max=50) String trackingNumber,
                           @Size(max=100) String sender, @Size(max=200) String description) {}
    public record Shelving(@Positive long shelfId) {}
    public record Hold(@Positive long slotId, @NotEmpty @Size(max=50) List<@NotNull @Positive Long> parcelIds) {}
    public record Confirmation(@NotBlank String holdId) {}
    public record Reschedule(@Positive long slotId) {}
    public record Shelf(@NotBlank @Size(max=50) String location, @Min(0) int capacity, boolean available) {}
    public record ShelfLayout(@Min(1) @Max(26) int cols, @Min(1) @Max(9) int rows) {}
    public record Slot(@NotNull LocalDate date, @NotNull LocalTime startTime, @NotNull LocalTime endTime,
                       @Min(0) int capacity, boolean available) {}
    public record StartPickup(@NotBlank @jakarta.validation.constraints.Email String email) {}
    public record Handover(@NotBlank @Size(max=50) String trackingNumber) {}
    public record Contact(@NotBlank @Size(max=500) String message, boolean responded) {}
    public record Storage(@NotBlank @Size(max=100) String location) {}
    public record IssueReport(@Positive long parcelId, @NotBlank @Pattern(regexp="Missing|Damaged|Wrong parcel|Other") String type,
                              @NotBlank @Size(max=500) String description, @Size(max=500) String evidence) {}
    public record Investigation(@NotBlank @Size(max=500) String message, @Size(max=500) String evidence) {}
    public record Resolution(@NotBlank @Size(max=500) String outcome) {}
    public record DamageAcceptance(@NotBlank @Size(max=500) String decision) {}
    public record Calendar(@NotNull LocalDate date, boolean working) {}
    public record StaffAccount(@NotBlank @jakarta.validation.constraints.Email @Size(max=100) String email,
            @NotBlank @Size(min=8,max=128) String password, @NotBlank @Size(max=50) String name,
            @NotBlank @Size(max=20) String staffNumber) {}
}
