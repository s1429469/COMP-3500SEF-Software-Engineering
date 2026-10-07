# MU88 Parcel - System Architecture Diagram

## Overview
This document describes the three‑tier architecture of the MU88 Parcel management system. The system is divided into presentation layer, business logic layer and data access layer. This layered architecture separates user interface, business rules and database storage, which improves maintainability, scalability and reusability of the project.

- **Presentation Layer**: User interface for different user groups, receives user input and displays system output.
- **Business Logic Layer**: Core business rules, handles parcel registration, booking, shelf management, QR credential generation and issue processing.
- **Data Access Layer**: Communicates with the relational database, responsible for reading and writing persistent data.

Data flows bidirectionally between adjacent layers. Requests go from presentation layer down to database, and responses return back to user interface.

## Architecture Diagram

```mermaid
flowchart TD
    subgraph Presentation Layer
        UI_Customer["Customer Web UI"]
        UI_Staff["Staff Web UI"]
        UI_Admin["Admin Web UI"]
    end

    subgraph Business Logic Layer
        Service_User["User Service"]
        Service_Parcel["Parcel Service"]
        Service_Booking["Booking Service"]
        Service_Shelf["Shelf & Slot Service"]
        Service_Notification["Notification Service"]
        Service_Issue["Issue & Audit Service"]
    end

    subgraph Data Access Layer
        Repository_User["User Repository"]
        Repository_Parcel["Parcel Repository"]
        Repository_Booking["Booking Repository"]
        Repository_Others["Other Repositories"]
    end

    DB[(Relational Database)]

    %% Connections
    UI_Customer --> Service_User
    UI_Customer --> Service_Parcel
    UI_Customer --> Service_Booking

    UI_Staff --> Service_Parcel
    UI_Staff --> Service_Issue

    UI_Admin --> Service_Shelf

    Service_User --> Repository_User
    Service_Parcel --> Repository_Parcel
    Service_Booking --> Repository_Booking
    Service_Shelf --> Repository_Others
    Service_Notification --> Repository_Others
    Service_Issue --> Repository_Others

    Repository_User --> DB
    Repository_Parcel --> DB
    Repository_Booking --> DB
    Repository_Others --> DB

    %% Return flow
    Service_User --> UI_Customer
    Service_Parcel --> UI_Customer
    Service_Booking --> UI_Customer
    Service_Parcel --> UI_Staff
    Service_Issue --> UI_Staff
    Service_Shelf --> UI_Admin

    Repository_User --> Service_User
    Repository_Parcel --> Service_Parcel
    Repository_Booking --> Service_Booking
    Repository_Others --> Service_Shelf
    Repository_Others --> Service_Notification
    Repository_Others --> Service_Issue
