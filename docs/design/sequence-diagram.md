# MU88 Parcel - Sequence Diagrams

## 1. Registration and Authentication (UC-01)

```mermaid
sequenceDiagram
    actor C as Customer
    participant App as Customer App
    participant API as Backend API
    participant Email as Email Service
    participant DB as Database

    C->>App: Enter email or select Google/WeChat
    App->>API: POST /auth/register
    API->>Email: Send OTP
    Email-->>C: OTP email
    C->>App: Enter OTP and set password
    App->>API: POST /auth/verify
    API->>DB: Create account
    DB-->>API: OK
    API-->>App: Account created
    App-->>C: Display home screen
```

## 2. Book Time Slot (UC-02)

```mermaid
sequenceDiagram
    actor C as Customer
    participant App as Customer App
    participant API as Backend API
    participant DB as Database
    participant Email as Email Service

    C->>App: Open Book Pickup
    App->>API: GET /slots?date=today
    API->>DB: Query available slots
    DB-->>API: Slot list with capacity
    API-->>App: Display slots
    C->>App: Select slot
    App->>API: POST /slots/{id}/reserve
    API->>DB: Lock slot for 5 min
    DB-->>API: Reserved
    API-->>App: Slot reserved
    C->>App: Confirm booking
    App->>API: POST /bookings
    API->>DB: Persist booking
    API->>API: Generate QR code
    API->>Email: Send confirmation
    Email-->>C: Booking confirmation email
    API-->>App: Booking confirmed
    App-->>C: Show confirmation
```

## 3. QR Code Pickup (UC-04)

```mermaid
sequenceDiagram
    actor C as Customer
    participant Staff as Staff Console
    participant API as Backend API
    participant DB as Database

    C->>Staff: Show QR code
    Staff->>API: POST /verify/qr
    API->>DB: Validate QR token
    DB-->>API: QR valid with linked parcels
    API->>DB: Mark booking In Progress
    API->>DB: Mark parcels Being Released
    DB-->>API: OK
    API-->>Staff: Display parcels to release
    Staff->>C: Hand over parcels
    C->>Staff: Confirm parcel barcodes
    Staff->>API: POST /verify/handover
    API->>DB: Mark parcels Released
    API->>DB: Invalidate QR
    API->>DB: Close booking
    DB-->>API: OK
    API-->>Staff: Handover confirmed
    Staff-->>C: Pickup complete
```

## 4. Parcel Check-in (UC-07)

```mermaid
sequenceDiagram
    actor S as Staff
    participant SC as Staff Console
    participant API as Backend API
    participant DB as Database
    actor C as Customer
    participant Email as Email Service

    S->>SC: Scan parcel barcode
    SC->>API: GET /parcels?tracking={no}
    API->>DB: Query parcel
    DB-->>API: Not found
    API-->>SC: New parcel
    S->>SC: Enter sender and description
    SC->>API: POST /parcels
    API->>DB: Create parcel record
    S->>SC: Assign shelf location
    SC->>API: PUT /parcels/{id}/shelf
    API->>DB: Update parcel status Ready
    API->>Email: Notify customer
    Email-->>C: Parcel ready email
    API-->>SC: Parcel registered
```

## 5. Handle Overdue Parcels (UC-09)

```mermaid
sequenceDiagram
    participant Sys as System
    participant API as Backend API
    participant DB as Database
    actor S as Staff
    actor C as Customer
    participant Email as Email Service

    Sys->>API: Check parcels over 72h
    API->>DB: Query overdue parcels
    DB-->>API: Overdue list
    API->>DB: Flag as Overdue
    API-->>S: Show overdue list
    S->>API: Attempt contact
    API->>Email: Send overdue email
    Email-->>C: Overdue notification
    C->>S: Confirms pickup
    S->>API: Offer immediate slot
    API->>DB: Create booking
    API-->>S: Booking created
```
API5 -> DB5: Create booking
API5 --> S5: Booking created

@enduml
