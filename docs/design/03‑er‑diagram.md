# MU88 Parcel - Entity Relationship Diagram

## Overview
This Entity Relationship (ER) Diagram describes the relational database design for the MU88 Parcel pickup system. It defines database entities (tables), their attributes, primary keys, foreign keys, and the relationships between tables. The ER model is used to create database tables for persistent data storage.

The diagram covers all core business entities: users, parcels, bookings, QR credentials, pickup slots, shelves, notifications, issue reports and audit logs.

## ER Diagram

```mermaid
erDiagram
    USER {
        int userId PK
        string email
        string password
        string phone
        string language
        string role
    }

    CUSTOMER {
        int customerId PK
        string studentId
        int userId FK
    }

    STAFF {
        int staffId PK
        string staffNumber
        int userId FK
    }

    ADMIN {
        int adminId PK
        int userId FK
    }

    PARCEL {
        int parcelId PK
        string trackingNumber
        string sender
        string description
        string status
        datetime registeredAt
        datetime readyAt
        datetime releasedAt
        int shelfId FK
        int bookingId FK
    }

    BOOKING {
        int bookingId PK
        datetime slotTime
        string status
        datetime createdAt
        int customerId FK
        int slotId FK
    }

    CREDENTIAL {
        int credentialId PK
        string qrCode
        datetime issuedAt
        datetime expiresAt
        boolean isUsed
        int bookingId FK
    }

    SLOT {
        int slotId PK
        date slotDate
        time startTime
        time endTime
        int capacity
        int bookedCount
    }

    SHELF {
        int shelfId PK
        string location
        int capacity
        int currentCount
    }

    NOTIFICATION {
        int notificationId PK
        string type
        string message
        datetime sentAt
        int customerId FK
    }

    ISSUE {
        int issueId PK
        string type
        string description
        string status
        datetime createdAt
        int parcelId FK
        int staffId FK
    }

    AUDITLOG {
        int logId PK
        string action
        string actor
        datetime timestamp
    }

    USER ||--o{ CUSTOMER : "is"
    USER ||--o{ STAFF : "is"
    USER ||--o{ ADMIN : "is"

    CUSTOMER ||--o{ BOOKING : "makes"
    CUSTOMER ||--o{ NOTIFICATION : "receives"
    CUSTOMER ||--o{ ISSUE : "reports"

    BOOKING ||--|| CREDENTIAL : "generates"
    BOOKING ||--o{ PARCEL : "contains"
    SLOT ||--o{ BOOKING : "has"

    STAFF ||--o{ ISSUE : "handles"
    STAFF ||--o{ AUDITLOG : "creates"

    ADMIN ||--o{ SLOT : "manages"
    ADMIN ||--o{ SHELF : "manages"
    ADMIN ||--o{ AUDITLOG : "views"

    SHELF ||--o{ PARCEL : "stores"
    PARCEL ||--o{ ISSUE : "may have"
