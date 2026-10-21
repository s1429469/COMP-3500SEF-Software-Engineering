# MU88 Parcel - User Flows

## Customer Flow

```mermaid
flowchart TD
    A[Open App] --> B{Logged in?}
    B -- No --> C[Login / Register]
    C --> D[OTP Verification]
    D --> E[Home]
    B -- Yes --> E
    E --> F[My Parcels]
    F --> G[Register Tracking Number]
    G --> H{Parcel Ready?}
    H -- No --> I[Wait for Arrival]
    H -- Yes --> J[Book Pickup]
    J --> K[Select Time Slot]
    K --> L[Confirm Booking]
    L --> M[QR Code Generated]
    M --> N[Email Notification]
    N --> O[Arrive at Station]
    O --> P[Show QR Code to Locker Scanner]
    P --> Q[Locker Verifies QR]
    Q --> R[Locker Door Opens]
    R --> S[Retrieve Parcels]
    S --> T[Scan Parcel Barcode]
    T --> U[Pickup Complete]
    U --> V[Pickup History]
    F --> W[Report Issue]
    E --> X[Notifications]
    E --> Y[Settings]
    Y --> Z[Language Selection]
```

## Staff Flow

```mermaid
flowchart TD
    A[Staff Login] --> B[Staff Dashboard]
    B --> C[Parcel Check-in]
    C --> D[Scan Barcode]
    D --> E{Parcel Exists?}
    E -- No --> F[Enter Parcel Details]
    E -- Yes --> G[Report Incident]
    F --> H[Assign Shelf Location]
    H --> I[Parcel Ready]
    I --> J[System Notifies Customer]
    B --> K[View Today's Bookings]
    K --> L[Filter by Slot Status]
    L --> M[Expand Slot Details]
    B --> N[Overdue Parcels]
    N --> O[Contact Customer]
    O --> P{Customer Responds?}
    P -- Yes --> Q[Offer Immediate Slot]
    P -- No --> R[Move to Storage]
    R --> S[Mark as Overdue]
    B --> T[Issue Handling]
    T --> U[Record Issue]
    U --> V[Investigate]
    V --> W[Resolve and Close]
```

## Administrator Flow

```mermaid
flowchart TD
    A[Admin Login] --> B[Admin Dashboard]
    B --> C[Slot Management]
    C --> D[Set Slot Length]
    D --> E[Set Capacity]
    E --> F[Set Opening Hours]
    F --> G[Set Holidays and Peak Periods]
    B --> H[Shelf Management]
    H --> I[Create Shelf Location]
    I --> J[Edit Shelf Capacity]
    B --> K[Reports and Logs]
    K --> L[Audit Log]
    K --> M[Daily Summary]
    K --> N[Performance Metrics]
    L --> O[Export CSV]
```
