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
    O --> P[Show QR Code]
    P --> Q[Staff Verifies]
    Q --> R[Confirm Parcel]
    R --> S[Scan Barcode]
    S --> T[Pickup Complete]
    T --> U[Pickup History]
    F --> V[Report Issue]
    V --> W[Issue Handling]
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
    B --> N[QR Verification]
    N --> O{QR Valid?}
    O -- Yes --> P[Confirm Handover]
    O -- No --> Q[Reject Scan]
    P --> R[Update Parcel Status]
    B --> S[Overdue Parcels]
    S --> T[Contact Customer]
    T --> U{Customer Responds?}
    U -- Yes --> N
    U -- No --> V[Move to Storage]
    V --> W[Mark as Overdue]
    B --> X[Issue Handling]
    X --> Y[Record Issue]
    Y --> Z[Investigate]
    Z --> AA[Resolve and Close]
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
