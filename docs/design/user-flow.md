# MU88 Parcel - User Flows

## Customer Flow

```mermaid
flowchart TD
    A[Open App] --> B{Logged in?}
    B -- No --> C[Login / Register]
    C --> D[Home]
    B -- Yes --> D
    D --> E[My Parcels]
    E --> F{Has Ready parcel?}
    F -- No --> G[Register Tracking Number]
    F -- Yes --> H[Book Pickup]
    H --> I[Select Time Slot]
    I --> J[Confirm Booking]
    J --> K[QR Code Display]
    K --> L[Arrive at Station]
    L --> M[Staff Scans QR]
    M --> N[Collect Parcels]
    N --> O[Confirm Handover]
    O --> P[Pickup History]
    D --> Q[Notifications]
    D --> R[Settings]
    R --> S[Language Selection]
    E --> T[Report Issue]
```

## Staff Flow

```mermaid
flowchart TD
    A[Staff Login] --> B[Staff Dashboard]
    B --> C[Parcel Check-in]
    C --> D[Scan Barcode or Enter Tracking No.]
    D --> E{Shelf Space?}
    E -- Yes --> F[Assign Shelf Location]
    E -- No --> G[Report Incident]
    F --> H[Parcel Ready]
    B --> I[Today's Bookings]
    I --> J[View Slot List]
    J --> K[QR Verification]
    K --> L{QR Valid?}
    L -- Yes --> M[Confirm Handover]
    L -- No --> N[Reject Scan]
    B --> O[Overdue Parcels]
    O --> P[Contact Customer]
    P --> Q{Customer Responds?}
    Q -- Yes --> K
    Q -- No --> R[Move to Storage]
    B --> S[Issue Handling]
    B --> T[Settings]
```

## Administrator Flow

```mermaid
flowchart TD
    A[Admin Login] --> B[Reports & Logs]
    B --> C[Audit Log]
    B --> D[Daily Summary]
    B --> E[Performance Metrics]
    B --> F[Slot Management]
    B --> G[Shelf Management]
    B --> H[Settings]
    C --> I[Export CSV]
    F --> J[Edit Slot Capacity]
    G --> K[Edit Shelf Locations]
```
    F --> J[Edit Slot Capacity]
    G --> K[Edit Shelf Locations]
```
