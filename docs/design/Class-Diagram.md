# MU88 Parcel - Class-Diagram

```mermaid
classDiagram
    class User {
        +int userId
        +string email
        +string password
        +string phone
        +string language
        +string role
        +login()
        +logout()
        +register()
        +setLanguage()
    }

    class Customer {
        +string studentId
        +viewParcels()
        +bookSlot()
        +cancelBooking()
        +registerTrackingNumber()
        +reportIssue()
    }

    class Staff {
        +string staffId
        +registerParcel()
        +assignShelf()
        +verifyQR()
        +viewBookings()
        +handleOverdue()
    }

    class Admin {
        +manageSlots()
        +manageShelves()
        +viewReports()
        +exportCSV()
    }

    class Parcel {
        +int parcelId
        +string trackingNumber
        +string sender
        +string description
        +string status
        +datetime registeredAt
        +datetime readyAt
        +datetime releasedAt
        +updateStatus()
    }

    class Booking {
        +int bookingId
        +datetime slotTime
        +string status
        +datetime createdAt
        +confirm()
        +cancel()
        +complete()
    }

    class Credential {
        +int credentialId
        +string qrCode
        +datetime issuedAt
        +datetime expiresAt
        +boolean isUsed
        +validate()
        +invalidate()
    }

    class Slot {
        +int slotId
        +date slotDate
        +time startTime
        +time endTime
        +int capacity
        +int bookedCount
        +checkAvailability()
        +reserve()
    }

    class Shelf {
        +int shelfId
        +string location
        +int capacity
        +int currentCount
        +assignParcel()
        +removeParcel()
    }

    class Notification {
        +int notificationId
        +string type
        +string message
        +datetime sentAt
        +send()
    }

    class Issue {
        +int issueId
        +string type
        +string description
        +string status
        +datetime createdAt
        +resolve()
        +close()
    }

    class AuditLog {
        +int logId
        +string action
        +string actor
        +datetime timestamp
        +record()
    }

    User <|-- Customer
    User <|-- Staff
    User <|-- Admin

    Customer "1" --> "*" Parcel : owns
    Customer "1" --> "*" Booking : makes
    Customer "1" --> "*" Notification : receives
    Customer "1" --> "*" Issue : reports

    Booking "1" --> "1" Credential : generates
    Booking "1" --> "*" Parcel : includes
    Booking "*" --> "1" Slot : reserved for

    Staff "1" --> "*" Parcel : registers
    Staff "1" --> "*" Booking : verifies
    Staff "1" --> "*" Issue : handles
    Staff "1" --> "*" AuditLog : creates

    Admin "1" --> "*" Slot : manages
    Admin "1" --> "*" Shelf : manages
    Admin "1" --> "*" AuditLog : views

    Parcel "*" --> "1" Shelf : stored on
    Parcel "1" --> "*" Issue : may have
    Slot "1" --> "*" Booking : contains
```
