# MU88 Parcel - Sequence Diagrams

## 1. Registration and Authentication (UC-01)

```mermaid
sequenceDiagram
    actor C as Customer
    participant App as Customer App
    participant API as Backend
    participant Email as Email Service
    participant DB as Database

    C->>App: Enter email
    App->>API: Register request
    API->>Email: Send OTP
    Email-->>C: OTP email
    C->>App: Enter OTP and password
    App->>API: Verify OTP
    API->>DB: Create account
    DB-->>API: Success
    API-->>App: Account created
    App-->>C: Show home screen
```

## 2. Book Time Slot (UC-02)

```mermaid
sequenceDiagram
    actor C as Customer
    participant App as Customer App
    participant API as Backend
    participant DB as Database
    participant Email as Email Service

    C->>App: Open Book Pickup
    App->>API: Request slot list
    API->>DB: Query slots
    DB-->>API: Slot list
    API-->>App: Show slots
    C->>App: Select slot
    App->>API: Reserve slot
    API->>DB: Reserve slot
    DB-->>API: Reserved
    API-->>App: Slot reserved
    C->>App: Confirm booking
    App->>API: Create booking
    API->>DB: Save booking
    API->>API: Create QR code
    API->>Email: Send confirmation
    Email-->>C: Confirmation email
    API-->>App: Booking confirmed
    App-->>C: Show confirmation
```

## 3. QR Code Pickup (UC-04)

```mermaid
sequenceDiagram
    actor C as Customer
    participant Locker as Locker Scanner
    participant API as Backend
    participant DB as Database

    C->>Locker: Show QR code
    Locker->>API: Verify QR
    API->>DB: Check QR
    DB-->>API: QR valid
    API->>DB: Update booking status
    API->>DB: Update parcel status
    DB-->>API: Success
    API-->>Locker: Open locker door
    C->>C: Retrieve parcels
    C->>Locker: Scan parcel barcode
    Locker->>API: Confirm handover
    API->>DB: Mark parcels Released
    API->>DB: Disable QR code
    API->>DB: Close booking
    DB-->>API: Success
    API-->>Locker: Handover confirmed
    Locker-->>C: Pickup complete
```

## 4. Parcel Check-in (UC-07)

```mermaid
sequenceDiagram
    actor S as Staff
    participant SC as Staff Console
    participant API as Backend
    participant DB as Database
    actor C as Customer
    participant Email as Email Service

    S->>SC: Scan parcel
    SC->>API: Check parcel
    API->>DB: Query parcel
    DB-->>API: Not found
    API-->>SC: New parcel
    S->>SC: Enter parcel details
    SC->>API: Register parcel
    API->>DB: Save parcel
    S->>SC: Assign shelf
    SC->>API: Update shelf
    API->>DB: Update parcel status
    API->>Email: Notify customer
    Email-->>C: Parcel ready email
    API-->>SC: Parcel registered
```

## 5. Handle Overdue Parcels (UC-09)

```mermaid
sequenceDiagram
    participant Sys as System
    participant API as Backend
    participant DB as Database
    actor S as Staff
    actor C as Customer
    participant Email as Email Service

    Sys->>API: Check overdue parcels
    API->>DB: Query overdue parcels
    DB-->>API: Overdue list
    API->>DB: Flag as overdue
    API-->>S: Show overdue list
    S->>API: Contact customer
    API->>Email: Send overdue email
    Email-->>C: Overdue notification
    C->>S: Confirm pickup
    S->>API: Offer slot
    API->>DB: Create booking
    API-->>S: Booking created
```
