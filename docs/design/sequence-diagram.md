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
