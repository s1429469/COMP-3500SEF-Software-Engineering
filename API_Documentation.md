# MU88 Backend API Documentation

REST API reference for the MU88 Parcel Pickup & Booking System backend.

- **Base URL:** `/api`
- **Content type:** `application/json` (exceptions noted per endpoint)
- **Authentication:** `Authorization: Bearer <token>` on all endpoints except the public ones listed below.

---

## Table of Contents

1. [Authentication](#authentication)
2. [Common Conventions](#common-conventions)
3. [Health Check](#health-check)
4. [Authentication & Account](#authentication--account)
5. [Parcel & Notification](#parcel--notification)
6. [Booking & Pickup](#booking--pickup)
7. [Issue & Attachment](#issue--attachment)
8. [Administration](#administration)

---

## Authentication

All protected endpoints require the token obtained from `POST /auth/login`.

```
Authorization: Bearer <token>
```

The token is tied to a server-side session (`APP_SESSION`) with an 8-hour expiry. The acting identity (role + user id) is always resolved from the token — requests never specify the operator themselves.

**Role abbreviations used below:**

| Label | Meaning |
|---|---|
| `Public` | No token required |
| `Any` | Any authenticated user (Customer, Staff or Admin) |
| `Customer` | Customer role only |
| `Staff` | Staff role only |
| `Admin` | Admin role only |

---

## Common Conventions

- **Success messages:** mutating endpoints typically return `{"message": "Success"}`.
- **Errors:** rule violations are returned as HTTP status codes (400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 423 locked, 500 server error).
- **Dates/times:** ISO-8601 (`yyyy-MM-dd` for dates, `HH:mm` for times).
- **IDs:** numeric (`long`) unless noted.

---

## Health Check

### `GET /api/health` — `Public`
Returns application status.

```json
{ "status": "UP", "application": "mu88-backend" }
```

### `GET /api/health/database` — `Public`
Checks database connectivity by running `SELECT 1 FROM DUAL`.

- `200` → `{ "status": "UP" }`
- `503` → `{ "status": "DOWN" }`

---

## Authentication & Account

### `POST /api/auth/code` — `Public`
Sends a 6-digit verification code to the given email (queued for dispatch).

```json
{ "email": "user@example.com" }
```

### `POST /api/auth/register` — `Public`
Registers a new customer using the emailed code.

```json
{
  "email": "user@example.com",
  "code": "123456",
  "password": "at-least-8-chars",
  "name": "Full Name",
  "studentId": "S12345"
}
```

| Field | Constraint |
|---|---|
| `email` | valid email, ≤100 chars |
| `code` | exactly 6 digits |
| `password` | 8–128 chars |
| `name` | ≤50 chars |
| `studentId` | ≤20 chars |

### `POST /api/auth/login` — `Public`
Logs in and returns a bearer token.

```json
{ "email": "user@example.com", "password": "secret", "language": "en" }
```

`language` (optional) is one of `en`, `zh-CN`, `zh-TW`.

### `POST /api/auth/logout` — `Any`
Revokes the current session token.

### `GET /api/me` — `Any`
Returns the current user profile.

### `PUT /api/me` — `Any`
Updates the current user profile.

```json
{ "name": "New Name", "phone": "12345678", "language": "zh-CN" }
```

### `PUT /api/me/password` — `Any`
Changes the current user's password (invalidates other sessions).

```json
{ "oldPassword": "current", "newPassword": "new-secret" }
```

---

## Parcel & Notification

### `GET /api/parcels` — `Any`
Lists parcels. Customers automatically receive only their own parcels.

| Query param | Type | Default | Description |
|---|---|---|---|
| `tracking` | string | — | Filter by tracking number |
| `customerId` | long | — | Filter by customer (Staff/Admin) |
| `history` | boolean | false | Include past/released parcels |
| `overdue` | boolean | false | Only overdue parcels |

### `GET /api/parcels/{id}` — `Any`
Returns parcel detail.

### `POST /api/parcels/tracking` — `Customer`
Registers a parcel by tracking number.

```json
{ "trackingNumber": "777466919151705", "sender": "Shop", "description": "Box" }
```

| Field | Constraint |
|---|---|
| `trackingNumber` | ≤50 chars |
| `sender` | ≤100 chars (optional) |
| `description` | ≤200 chars (optional) |

### `POST /api/staff/parcels/intake` — `Staff`
Staff intake of an arriving parcel (same body as tracking registration).

### `PUT /api/staff/parcels/{id}/shelf` — `Staff`
Assigns a parcel to a shelf slot.

```json
{ "shelfId": 3 }
```

### `POST /api/staff/parcels/{id}/contacts` — `Staff`
Records an overdue-contact attempt.

```json
{ "message": "Parcel ready for pickup", "responded": false }
```

### `POST /api/staff/parcels/{id}/storage` — `Staff`
Moves a parcel to a different storage location.

```json
{ "location": "A-12" }
```

### `GET /api/notifications` — `Customer`
Returns the current customer's notifications, newest first.

---

## Booking & Pickup

### `GET /api/slots` — `Any`
Lists available time slots.

| Query param | Type | Default | Description |
|---|---|---|---|
| `date` | date | today | Start date |
| `days` | int | 7 | Number of days to list |

### `POST /api/bookings/holds` — `Customer`
Reserves a slot (5-minute hold) for a set of parcels.

```json
{ "slotId": 12, "parcelIds": [101, 102] }
```

Returns a `holdId` string used to confirm.

### `DELETE /api/bookings/holds/{holdId}` — `Customer`
Releases a hold.

### `POST /api/bookings` — `Customer`
Confirms a booking from a hold.

```json
{ "holdId": "hold-uuid" }
```

### `GET /api/bookings` — `Any`
Lists bookings.

| Query param | Type | Description |
|---|---|---|
| `date` | date | Filter by date |
| `status` | string | Filter by status |

### `GET /api/staff/bookings/slots` — `Staff`
Returns bookings grouped by time slot.

| Query param | Type | Default |
|---|---|---|
| `date` | date | today |
| `status` | string | — |

### `GET /api/bookings/{id}` — `Any`
Returns booking detail.

### `GET /api/bookings/{id}/qr` — `Any`
Returns the pickup credential as a PNG QR code (`image/png`, `Cache-Control: no-store`).

### `POST /api/bookings/{id}/cancel` — `Any`
Cancels a booking and releases the slot.

### `PUT /api/bookings/{id}/slot` — `Customer`
Reschedules a booking to another slot.

```json
{ "slotId": 15 }
```

### `POST /api/staff/bookings/{id}/start` — `Staff`
Starts the pickup (verifies the customer by email).

```json
{ "email": "customer@example.com" }
```

### `POST /api/bookings/{id}/handover` — `Any`
Completes handover by scanning the parcel tracking number.

```json
{ "trackingNumber": "777466919151705" }
```

---

## Issue & Attachment

### `GET /api/issues` — `Any`
Lists issues (scoped by role).

### `GET /api/issues/{id}` — `Any`
Returns issue detail.

### `POST /api/issues` — `Any`
Reports an issue.

```json
{
  "parcelId": 101,
  "type": "Damaged",
  "description": "Box was damaged",
  "evidence": "Photo taken at counter"
}
```

| Field | Constraint |
|---|---|
| `parcelId` | positive long |
| `type` | `Missing` \| `Damaged` \| `Wrong parcel` \| `Other` |
| `description` | ≤500 chars |
| `evidence` | ≤500 chars (optional) |

### `POST /api/issues/{id}/attachments` — `Any`
Uploads a photo attachment (`multipart/form-data`, field name `file`).

### `GET /api/issues/{id}/attachments/{attachmentId}` — `Any`
Downloads an attachment (binary with original content type).

### `POST /api/staff/issues/{id}/notes` — `Staff`
Adds an investigation note.

```json
{ "message": "Checked with courier", "evidence": "Log #123" }
```

### `POST /api/staff/issues/{id}/resolve` — `Staff`
Records the resolution outcome.

```json
{ "outcome": "Refund issued" }
```

### `POST /api/staff/issues/{id}/communicate` — `Staff`
Marks the resolution as communicated to the customer.

### `POST /api/staff/issues/{id}/close` — `Staff`
Closes the issue.

### `POST /api/staff/issues/{id}/accept-damage` — `Staff`
Records a customer's damage-acceptance decision.

```json
{ "decision": "Accepted" }
```

---

## Administration

### `GET /api/shelves` — `Any`
Lists shelves.

### `POST /api/admin/shelves` — `Admin`
Adds a shelf.

```json
{ "location": "A-01", "capacity": 10, "available": true }
```

### `POST /api/admin/shelves/layout` — `Admin`
Generates a grid of shelves automatically.

```json
{ "cols": 5, "rows": 3 }
```

| Field | Constraint |
|---|---|
| `cols` | 1–26 |
| `rows` | 1–9 |

### `PUT /api/admin/shelves/{id}` — `Admin`
Updates a shelf.

### `DELETE /api/admin/shelves/{id}` — `Admin`
Retires a shelf.

### `POST /api/admin/slots` — `Admin`
Adds a time slot.

```json
{ "date": "2026-12-07", "startTime": "09:00", "endTime": "09:15", "capacity": 50, "available": true }
```

### `PUT /api/admin/slots/{id}` — `Admin`
Updates a time slot.

### `DELETE /api/admin/slots/{id}` — `Admin`
Disables a time slot.

### `POST /api/admin/slots/unlock` — `Admin`
Unlocks (and auto-creates) all time slots for a day.

| Query param | Type | Description |
|---|---|---|
| `date` | date | The day to unlock (required) |

Response: `{ "updated": <count> }`

### `PUT /api/admin/calendar` — `Admin`
Sets a service day as working or not.

```json
{ "date": "2026-12-25", "working": false }
```

### `POST /api/admin/staff` — `Admin`
Creates a staff account.

```json
{ "email": "staff@example.com", "password": "secret", "name": "Staff Name", "staffNumber": "ST001" }
```

### `GET /api/admin/logs` — `Admin`
Queries the audit log.

| Query param | Type | Description |
|---|---|---|
| `from` | date | Start date |
| `to` | date | End date |
| `actor` | string | Filter by actor |
| `parcelId` | long | Filter by parcel |
| `action` | string | Filter by action |

### `GET /api/admin/logs.csv` — `Admin`
Exports the audit log as CSV (`text/csv`).

### `GET /api/admin/summary` — `Admin`
Returns summary statistics for a date range.

| Query param | Type | Description |
|---|---|---|
| `from` | date | Start date (required) |
| `to` | date | End date (required) |

### `GET /api/admin/metrics` — `Admin`
Returns admin dashboard metrics.

### `GET /api/staff/dashboard` — `Staff`
Returns staff dashboard metrics.

### `GET /api/admin/mail` — `Admin`
Lists the mail queue (recipient, subject, status, attempts, timestamps).

---

## Summary

| Module | Endpoint count |
|---|---|
| Health Check | 2 |
| Authentication & Account | 7 |
| Parcel & Notification | 8 |
| Booking & Pickup | 12 |
| Issue & Attachment | 10 |
| Administration | 17 |
| **Total** | **56** |
