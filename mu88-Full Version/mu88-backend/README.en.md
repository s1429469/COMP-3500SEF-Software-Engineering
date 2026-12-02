# MU88 Parcel Pickup Booking System — Backend

[中文版](README.md)

The backend uses Spring Boot 3.5.7, Java 21, Maven, and Spring JDBC / JdbcTemplate.
Oracle Database Free runs in Docker. Use `dev.ps1` for normal startup.
The default application address is http://127.0.0.1:8081/.

Implemented features include account authentication, tracking registration and parcel intake,
shelf management, booking holds and confirmation, manual handover, overdue parcel handling,
issue handling with photo attachments, in-app notifications, an email queue, and administrative reports.
The original HTML, JavaScript, and CSS files remain unchanged. Backend resource routes and
additional adapter scripts connect the pages to the API.

## Contents

- [Project Structure](#project-structure)
- [First-Time Setup](#first-time-setup)
- [Running and Building](#running-and-building)
- [Database and Data Maintenance](#database-and-data-maintenance)
- [Frontend Integration](#frontend-integration)
- [Business Workflow and Rules](#business-workflow-and-rules)
- [Email and Verification Codes](#email-and-verification-codes)
- [HTTP API](#http-api)
- [Current Limitations and Deployment](#current-limitations-and-deployment)
- [Troubleshooting](#troubleshooting)

## Project Structure

Keep the backend and frontend directories next to each other. The backend reads these frontend files:

```text
MU88/
├── mu88-backend/
│   ├── README.md
│   ├── README.en.md
│   ├── pom.xml
│   ├── dev.ps1
│   ├── oracle.ps1
│   ├── mvn.ps1
│   ├── compose.yaml
│   ├── scripts/
│   │   ├── check-oracle.sh
│   │   ├── run-sql.ps1
│   │   └── run-sql.sh
│   ├── sql/
│   └── src/main/
│       ├── java/com/mu88/backend/
│       │   ├── Mu88BackendApplication.java
│       │   ├── business/
│       │   │   ├── controller/
│       │   │   ├── service/
│       │   │   └── repository/
│       │   └── health/
│       └── resources/
│           ├── application.yml
│           ├── application-local.yml
│           └── application-oracle.yml
├── assets/
├── customer/
├── staff/
├── admin/
├── index.html
├── login.html
└── register.html
```

| File or directory | Purpose |
|---|---|
| `dev.ps1` | Sets the application port and starts the backend with the Oracle profile; can initialize demo account passwords. |
| `oracle.ps1` | Initializes local database passwords, starts Oracle, displays its status, checks connectivity, stops Oracle, or starts the backend. |
| `mvn.ps1` | Uses the project-local Maven installation and dependency cache to compile, package, or run the application. |
| `compose.yaml` | Defines the Oracle image, loopback port binding, password mounts, health check, and data volume. |
| `scripts/` | Oracle connectivity checks and SQL execution tools. |
| `sql/` | Table creation, demo data, incremental migrations, and read-only inspection. |
| `application.yml` | Shared configuration; binds to the local machine, defaults to the local profile, and does not run SQL automatically. |
| `application-local.yml` | H2 in-memory database configuration for basic local runs; does not retain production business data. |
| `application-oracle.yml` | Oracle environment variables, connection pool, session time zone, and scheduled task configuration. |
| `.secrets/` | Local database and demo login passwords; exclude from sharing and version control. |
| `.tools/` | Maven and dependency caches; exclude from sharing and version control. |
| `target/` | Build output; exclude from source sharing and version control. |

Business code follows Controller → Service → Repository.
`InputModels.java` defines request objects and validation. `BusinessController` receives HTTP requests.
Services enforce permissions and business rules. `BusinessRepository` executes SQL through JdbcTemplate.
`@Transactional` commits or rolls back a sequence of database changes as one transaction.

To start reading the code, follow a single query:
`GET /api/parcels → BusinessController → ParcelService.list → BusinessRepository → Oracle`.
Booking concurrency is handled with database transactions and row locks; there is no need to create threads manually.

## First-Time Setup

These steps are for a new machine and a new database. For an existing environment,
go to [Running and Building](#running-and-building).
Do not recreate tables, reseed data, or regenerate passwords for an existing database.
Run all PowerShell commands from the `mu88-backend/` directory.

### 1. Install the Runtime

Install JDK 21 and Docker Desktop. Configure Docker to use Linux containers.
`mvn.ps1` uses `JAVA_HOME` when available; otherwise, it locates the JDK from the `javac` command.

Download and extract the project-local Maven installation:

```powershell
New-Item -ItemType Directory -Path .tools -Force
Invoke-WebRequest -UseBasicParsing -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.11/apache-maven-3.9.11-bin.zip' -OutFile '.tools\apache-maven-3.9.11-bin.zip'
Expand-Archive -Path '.tools\apache-maven-3.9.11-bin.zip' -DestinationPath '.tools'
```

Download Maven only once. The first build also downloads dependencies and caches them in `.tools/repository/`.
`-ExecutionPolicy Bypass` applies only to the script subprocess; it does not change the system execution policy.

### 2. Initialize Oracle

Open Docker Desktop and confirm that the engine is running, then execute:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 init
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 start
```

`init` generates two independent random passwords and refuses to overwrite existing passwords.
`start` pulls the image, initializes the database, and waits for its health check.
The first startup may take several minutes. Allow several GB of disk space and sufficient Docker memory.

A successful startup should show a healthy database and output `USER=MU88`, `PDB=FREEPDB1`,
and `DATABASE_QUERY_OK`.

### 3. Create Tables and Apply Migrations

For a new database, run the scripts in this order, once each.
Script 02 provides optional demo data. Include it if you need the three demo accounts below,
and run it before the migrations.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\01-create-tables.sql
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\02-seed-demo.sql
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\04-business-upgrade.sql
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\05-character-lengths.sql
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\06-issue-attachments.sql
```

The missing script number 03 does not affect initialization.
The application does not automatically create tables, run these scripts, or execute the original files in `db/`.

### 4. Initialize Demo Accounts and Start the Application

The sharing package does not include `.secrets`. `oracle.ps1 init` creates this directory
and generates independent Oracle passwords on each team member's machine.
For a new environment with script 02 applied, save the demo login password below before initializing the accounts:

```powershell
$demoPasswordFile = Join-Path (Get-Location).Path '.secrets/demo-login-password.txt'
if (-not (Test-Path -LiteralPath $demoPasswordFile)) {
    [System.IO.File]::WriteAllText($demoPasswordFile, 'Mu88!59061518978FCF71A83F5FC61405EDED')
}
powershell -NoProfile -ExecutionPolicy Bypass -File .\dev.ps1 -InitializeDemoAccounts
```

This option replaces unusable demo password markers only; it does not reset existing usable passwords.
The three roles below share this initial local demo password: `Mu88!59061518978FCF71A83F5FC61405EDED`.
This password is for local demo accounts only; it is not an Oracle database password.
The commands preserve any existing password file. In an existing environment, use the password
in that file; after changing an account password through the application, use the new password.

| Role | Email |
|---|---|
| Customer | `student.demo@example.test` |
| Staff | `staff.demo@example.test` |
| Administrator | `admin.demo@example.test` |

Open http://127.0.0.1:8081/ and sign in through `/login.html`.
The prototype password `demo1234` is not the backend password.
The demo login password is also separate from the Oracle connection password.

## Running and Building

### Start and Stop

Startup order: Docker Desktop → Oracle → backend.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 start
powershell -NoProfile -ExecutionPolicy Bypass -File .\dev.ps1
```

| Address | Purpose |
|---|---|
| http://127.0.0.1:8081/ | Page navigation |
| http://127.0.0.1:8081/login.html | Shared login page |
| http://127.0.0.1:8081/register.html | Customer registration |
| http://127.0.0.1:8081/api/health | Application health check |
| http://127.0.0.1:8081/api/health/database | Executes a database query |

The database check returns HTTP 200 with `{"status":"UP"}` when the query succeeds.
On database failure, it returns HTTP 503 with `{"status":"DOWN"}` without exposing connection passwords.
A successful connectivity check does not prove that the business tables have been initialized.

Press Ctrl+C in the backend terminal to stop the application. To stop Oracle:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 stop
```

To use another port:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\dev.ps1 -Port 8082
```

Then open `http://127.0.0.1:8082/`.
If the port is occupied, the script reports the owning PID without terminating other processes.

### Build

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\mvn.ps1 package
```

This produces `target/mu88-backend-0.0.1-SNAPSHOT.jar`.
Running the JAR with the default configuration selects the H2 in-memory database,
which cannot replace the Oracle business environment.
For normal development, use `dev.ps1`: it checks Oracle, loads local database credentials,
selects the oracle profile, and starts the application.
Running the JAR also requires the frontend files in the adjacent directories.

### Environment Variables

| Variable | Purpose |
|---|---|
| `SERVER_PORT` | HTTP port; `dev.ps1` defaults to 8081, while the shared configuration defaults to 8080. |
| `SERVER_ADDRESS` | HTTP bind address; defaults to `127.0.0.1`. |
| `SPRING_PROFILES_ACTIVE` | Selects the database configuration; use `oracle` for business operations. |
| `MU88_DB_URL` | Oracle JDBC URL; locally, `jdbc:oracle:thin:@//127.0.0.1:1521/FREEPDB1`. |
| `MU88_DB_USERNAME`, `MU88_DB_PASSWORD` | Oracle application credentials; the startup script loads the local configuration. |
| `MU88_TIME_ZONE` | Application time zone; defaults to Hong Kong time. |
| `MU88_DB_TIME_ZONE` | Oracle connection session time zone; defaults to `+08:00`. |
| `MU88_FRONTEND_ROOT` | Frontend root directory; if unset, the backend locates it from the working directory and its parent. |
| `MU88_FRONTEND_ORIGINS` | Allowed cross-origin sources; configure when using a separate frontend server. |

When changing time zones, set both the application and database time zones
to avoid mixing container UTC with local time.
See [Email and Verification Codes](#email-and-verification-codes) for SMTP settings.

## Database and Data Maintenance

### Initialization Scripts

| Script | Purpose |
|---|---|
| `01-create-tables.sql` | Creates 12 core tables in an empty schema, including the syntax correction to the original PARCEL foreign-key separator. |
| `02-seed-demo.sql` | Inserts 20 initial demo records across the tables, including accounts for all three roles; this is not a set of 20 parcels. |
| `04-business-upgrade.sql` | Adds sessions, verification codes, holds, history relations, contact records, investigation notes, the email queue, and the service calendar. |
| `05-character-lengths.sql` | Uses character-based string lengths to support Chinese text. |
| `06-issue-attachments.sql` | Adds the issue attachment table and stores photos in Oracle BLOBs. |
| `inspect.sql` | Read-only queries for the current user, PDB, and table names. |

After migration, the schema contains 23 tables, retaining the original 12 tables and existing business data.
The SQL execution tool accepts files inside the backend directory only, uses the MU88 application account,
and does not print connection passwords.
Oracle DDL commits implicitly. If a script fails partway through, inspect the statements already applied
before attempting to run the entire table-creation or migration script again.

Demo passwords are unusable markers. Demo QR codes are not valid pickup credentials,
and notification records do not prove that email has been sent.
Historical booking times are for demonstration only. Do not import seed data into a production environment.

### Connection and Inspection

The Oracle image is the community-maintained `gvenzl/oracle-free:23.26.2-slim`.
It includes Oracle Database Free but is not an Oracle-published container image.
The database port binds to `127.0.0.1:1521` only and is not exposed to the LAN or the public internet.

Use these settings in Oracle SQL Developer:

| Field | Value |
|---|---|
| Connection type | Basic |
| Username | `mu88` |
| Password | Contents of the local `.secrets/oracle-app-password.txt` file |
| Host | `127.0.0.1` |
| Port | `1521` |
| Service name, not SID | `FREEPDB1` |

Check container status, SQL connectivity, and logs:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 status
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 check
docker compose logs --tail 100 oracle
```

If initial startup times out, inspect the status and logs before retrying; keep the data volume.
Check logs for sensitive information before sharing them.
Do not use SYS or SYSTEM as the backend application account.

### Passwords and Data Retention

| Local file | Purpose |
|---|---|
| `.secrets/oracle-admin-password.txt` | Initial Oracle administrator password. |
| `.secrets/oracle-app-password.txt` | MU88 database connection password. |
| `.secrets/demo-login-password.txt` | Initial demo application account password. |

Compose secrets are ordinary local files mounted read-only, not encrypted storage.
Restrict file access and avoid synchronizing them through shared directories.
For an existing database, keep `.secrets`.
Editing a password file does not automatically change the password inside Oracle.
Database password changes require updating both the database account and the local configuration.

Data is stored in Docker's `mu88_oracle-data` volume.
After stopping Oracle, `start` reuses the same volume.
`docker compose down -v` deletes database data and is not the normal stop command.
A data volume does not replace backups; arrange separate backup and restore verification.

When sharing source code, exclude `.secrets/`, `.tools/`, `target/`, `src/test/`,
local configuration, logs, and database backups.
Each team member should generate passwords and initialize Oracle on their own machine.
The source package does not include the original developer machine's database records.

## Frontend Integration

### Files and Loading

Preserve the original root and role-specific HTML files, along with `auth.js`, `grid-picker.js`,
`customer-menu.js`, `demo.js`, `main.js`, and `common.css`.
The backend reads HTML directly from disk and loads additional integration scripts through resource routes:

| Request or file | Behavior |
|---|---|
| `/assets/js/demo.js` | Returns `api.js` in the HTTP response while preserving the original `demo.js` on disk. |
| `/assets/js/auth.js` | Returns the original `auth.js` concatenated with the added `auth-api.js`. |
| `api.js` | Handles shared requests, tokens, and role module loading. |
| `customer-api.js`, `staff-api.js`, `admin-api.js` | Integrate API operations for each role. |
| `frontend-update.js` | Loads after the role modules and binds updated page controls. |
| `api.css` | Adds styles for API feedback and dynamic controls. |

Adapter scripts intercept prototype submissions through capture-phase events and use the original page controls.
Access the pages through the backend HTTP address.
Opening HTML files directly or through a basic static server runs the frontend prototype.

### Page Mapping

The original C01, S01, and A01 login pages redirect to `/login.html`.
S04 redirects to the updated S03 parcel intake page. Registration uses `/register.html`.

| Page | API behavior |
|---|---|
| A07 Shelf Management | Generates missing grid positions and blocks or opens them; each new position has capacity 1. Existing shelves, occupancy, and blocking states are retained. |
| A06 Slot Management | Creates and edits fifteen-minute slots; disabling a slot retains existing bookings. |
| C05 Tracking Registration, S03 Parcel Intake | Customers register tracking numbers; staff confirm the same tracking number and assign a real shelf. |
| C06 Booking | Selects Ready parcels and a slot, creates a five-minute hold, then confirms the booking. |
| C07 Booking Confirmation | Remains static and does not read live booking data. |
| C14 Manage Booking | Displays live bookings and supports cancellation and rescheduling; failed rescheduling retains the original booking. |
| C12, S10, A08 Settings | Uses the password-change API; staff and administrator language preferences are stored in the database. |

The shelf UI reuses the grid, legend, and cells from the original `grid-picker.js`.
When no standard layout has been generated, the original default 6×5 grid is retained.
Legacy locations such as `A-1-01` map to the grid through the response field `gridCode=A-01`,
while retaining their actual shelf IDs, database location codes, capacities, and existing parcels.
Grid generation reuses these locations rather than creating duplicates.
Occupied, blocked, or disabled positions display as Occupied.
Unconfigured cells cannot be submitted for shelf assignment.

Password changes reuse the original three-field dialog: current password, new password, and confirmation.
Staff names, email addresses, and phone numbers remain in their original text positions;
the save button persists language settings.
The integration does not add shelf buttons or menus or rewrite the original layout styles.
Registration uses the real verification-code API; the prototype's fixed code does not automatically pass.

## Business Workflow and Rules

### Suggested Integration Workflow

1. An administrator creates a shelf with available capacity and a fifteen-minute slot for tomorrow.
2. A customer registers a new tracking number; the page shows Awaiting Arrival.
3. Staff enter the same tracking number, reuse the record, and assign a shelf; the parcel becomes Ready.
4. The customer selects parcels and a slot, reserves them for five minutes, and confirms the booking.
5. Use C14 to view the booking and check cancellation and rescheduling. Cancellation releases parcels and slot capacity while retaining history.
6. At the slot start time, staff open Manual Pickup and enter the booking ID and customer email.
7. The customer or staff enter the tracking number to confirm handover. The parcel becomes Released, and shelf occupancy decreases.
8. Report any issue before handover. Staff record the investigation and outcome, confirm communication, and then close the issue.
9. An administrator reviews audit logs and statistics and exports CSV data.

### Authentication and Data Access

- Customer identity comes from the database session associated with the Bearer Token.
  The backend does not trust operator or customer identity supplied by the frontend.
- Login tokens are stored in the current tab's sessionStorage, separately by role.
  Sessions remain valid for eight hours.
- Logout or password changes revoke the corresponding sessions.
  Three consecutive failed login attempts lock the account for fifteen minutes.
- Passwords require at least eight characters and use PBKDF2-HMAC-SHA256 with random salts.
- Customers can access their own parcels, bookings, notifications, and issues only.
  Staff and administrators operate according to endpoint role permissions.

### Parcels and Shelves

- Each tracking number has one parcel record.
  Unmatched parcels have a null `customerId`, distinct from Registered/Ready status;
  they can be shelved before being matched to a customer.
- Transactions maintain shelf occupancy, which must not exceed capacity.
  A shelf must be empty before retirement.
- Making a shelf unavailable blocks new assignments and bookings without invalidating existing bookings.
- `readyAt` is written only when the parcel first becomes Ready.
  A parcel not handed over within seventy-two hours is marked overdue.
- Moving a parcel to storage is allowed after two contact attempts without a response.
  A customer response or a valid booking prevents the move.

### Bookings and Pickup

- One booking uses one slot place regardless of how many parcels it contains.
- Slot and parcel holds use transactions and row locks and are checked again on confirmation.
  Holds remain valid for five minutes.
- The pickup window runs from the slot start until fifteen minutes after the slot ends.
  A fifteen-minute slot therefore has a thirty-minute pickup window.
- Future bookings cannot start early. Pickup is blocked after the window closes,
  and completed bookings cannot be handed over again.
- Completed or expired bookings do not release that slot's `bookedCount`.
  Cancellation or rescheduling releases the count.
- If capacity is reduced below the number already booked, existing bookings remain
  and new bookings are blocked.
- Parcel status history and `BOOKING_PARCEL` relations are retained.
  Cancellation or expiry does not delete booking history.

### Issues and Notifications

- An issue blocks normal handover. A damaged parcel may be handed over after recording
  customer consent, while the investigation remains open.
- Investigation progress is not a resolution. Closing an issue requires a recorded outcome
  and confirmation that the result has been communicated to the customer.
- Attachments support PNG/JPEG, up to 2 MB per image and ten images per issue.
  They are stored in Oracle BLOBs. Uploads and downloads require permission checks;
  SVG and executable attachments are not accepted.
- Without a configured service calendar, seven working days are calculated using Monday through Friday.
  Holidays can be configured separately.

## Email and Verification Codes

Without SMTP configuration, in-app notifications and email queue entries are saved,
but no email is actually sent. New customers cannot receive registration codes;
demo accounts remain available for local integration.
Verification codes are not returned in API responses or logs.

Set your email provider's parameters in the PowerShell window before starting the application:

```powershell
$env:MU88_SMTP_HOST = 'smtp.example.com'
$env:MU88_SMTP_PORT = '587'
$env:MU88_SMTP_USERNAME = 'your-mailbox@example.com'
$env:MU88_SMTP_PASSWORD = 'your-mail-provider-app-password'
$env:MU88_SMTP_FROM = 'your-mailbox@example.com'
$env:MU88_SMTP_AUTH = 'true'
$env:MU88_SMTP_TLS = 'true'
powershell -NoProfile -ExecutionPolicy Bypass -File .\dev.ps1
```

These values are examples and must be replaced with actual provider settings.
Do not commit passwords to Git, include them in screenshots, or send them in chat.

Verification codes remain valid for ten minutes, allow up to five incorrect attempts,
and can be requested at most once per minute.
Email is processed in batches every thirty seconds. Failed delivery is retried
and marked Failed after five failures.
Administrators can inspect delivery status but cannot retrieve message bodies containing codes through the API.

Business commits are separate from SMTP calls; email failure does not delete a booking.
Delivery uses at-least-once semantics, so an unexpected process crash can cause duplicate emails.
Notification `sentAt` records when the in-app notification was generated;
actual email delivery time is recorded in `MAIL_QUEUE.sentAt`.

## HTTP API

Base URL: `http://127.0.0.1:8081/api`.
Paths in the tables below omit the `/api` prefix.
Requests require a login token except for health checks, verification-code requests, registration, and login.
Use `application/json` for JSON bodies and `multipart/form-data` for attachment uploads.

```http
Authorization: Bearer <token returned by login>
Content-Type: application/json
```

Login returns `{token,user}`. List endpoints return JSON arrays directly;
database field names are usually uppercase. Errors return `{message}`.
The token determines the acting identity; requests cannot choose the operator.

| HTTP status | Meaning |
|---|---|
| 400 | Invalid input |
| 401 | Not logged in or invalid token |
| 403 | Permission denied |
| 404 | Record does not exist or does not belong to the current customer |
| 409 | State conflict |
| 423 | Account locked |
| 503 | Database failure |

### Health Checks

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Application status. |
| GET | `/health/database` | Executes `SELECT 1 FROM DUAL` to check the database. |

### Accounts

| Method | Path | Request body |
|---|---|---|
| POST | `/auth/code` | `email` |
| POST | `/auth/register` | `email, code, password, name, studentId` |
| POST | `/auth/login` | `email, password, language`; language is optional. |
| POST | `/auth/logout` | None |
| GET | `/me` | None |
| PUT | `/me` | `name, phone, language` |
| PUT | `/me/password` | `oldPassword, newPassword` |
| POST | `/admin/staff` | `email, password, name, staffNumber` |

`language` is `en`, `zh-CN`, or `zh-TW`.
Customer registration requires an email verification code.
There is no administrator self-registration endpoint; only administrators can create staff accounts.

### Parcels and Notifications

| Method | Path | Parameters or description |
|---|---|---|
| GET | `/parcels` | Query: `tracking, customerId, history, overdue`; customers can see their own data only. |
| GET | `/parcels/{id}` | Details, including `history` and `contacts`. |
| POST | `/parcels/tracking` | Customer: `trackingNumber, sender, description`; the last two fields are optional. |
| POST | `/staff/parcels/intake` | Staff: `trackingNumber, sender, description`. |
| PUT | `/staff/parcels/{id}/shelf` | Staff: `shelfId`. |
| POST | `/staff/parcels/{id}/contacts` | Staff: `message, responded`. |
| POST | `/staff/parcels/{id}/storage` | Staff or administrator: `location`. |
| GET | `/notifications` | Customer in-app notifications. |

`history=true` returns Released parcels. `overdue=true` returns overdue parcels not yet handed over.
Staff queries may use `customerId`; passing it as a customer does not change the customer's access scope.

### Bookings and Manual Handover

| Method | Path | Parameters or description |
|---|---|---|
| GET | `/slots` | Query: `date=YYYY-MM-DD, days=1..7`; defaults to seven days starting today. |
| POST | `/bookings/holds` | Customer: `slotId, parcelIds` array. |
| DELETE | `/bookings/holds/{holdId}` | Customer releases their own hold. |
| POST | `/bookings` | Customer: `holdId`. |
| GET | `/bookings` | Query: `date, status`; customers see their own bookings only. |
| GET | `/staff/bookings/slots` | Staff view slots, counts, abbreviated customer names, and booking IDs grouped by `date, status`. |
| GET | `/bookings/{id}` | Booking details and all historically linked parcels. |
| POST | `/bookings/{id}/cancel` | Cancels a Scheduled booking. |
| PUT | `/bookings/{id}/slot` | Customer: `slotId`. |
| POST | `/staff/bookings/{id}/start` | Staff submit `email` after verifying the customer's identity. |
| POST | `/bookings/{id}/handover` | Customer or staff: `trackingNumber`. |

Create a hold:

```json
{"slotId":3,"parcelIds":[4,5]}
```

The response includes `holdId` and `expiresInSeconds=300`. Confirm the booking with:

```json
{"holdId":"hold ID returned by the previous request"}
```

QR-code generation, QR-code recognition, and barcode recognition endpoints are not implemented.
Expired bookings are automatically marked Expired;
the list filter `status=No-Show` queries the Expired state.

### Issues and Attachments

| Method | Path | Parameters or description |
|---|---|---|
| GET | `/issues` | Customers see issues for their own parcels only. |
| GET | `/issues/{id}` | Details and investigation notes. |
| POST | `/issues` | Customer or staff: `parcelId, type, description, evidence`; evidence is optional. |
| POST | `/issues/{id}/attachments` | Customer or staff: multipart `file` field; PNG/JPEG up to 2 MB. |
| GET | `/issues/{id}/attachments/{attachmentId}` | Downloads a photo after permission checks. |
| POST | `/staff/issues/{id}/notes` | Staff: `message, evidence`; evidence is optional. |
| POST | `/staff/issues/{id}/resolve` | Staff: `outcome`. |
| POST | `/staff/issues/{id}/communicate` | Staff confirm that the outcome was communicated and queue an email copy. |
| POST | `/staff/issues/{id}/close` | Staff close an issue that has been resolved and communicated. |
| POST | `/staff/issues/{id}/accept-damage` | Staff: `decision`, recording customer consent to receive the damaged parcel. |

`type` is `Missing`, `Damaged`, `Wrong parcel`, or `Other`.
Issues must be reported during a valid pickup workflow, before handover confirmation.
`evidence` is a text record or reference; upload photos separately through the attachment endpoint.

### Administration and Reports

| Method | Path | Parameters or description |
|---|---|---|
| GET | `/shelves` | Shelf list. |
| POST | `/admin/shelves` | `location, capacity, available`. |
| POST | `/admin/shelves/layout` | `cols` (1–26), `rows` (1–9); creates missing A-01-style positions with capacity 1, retaining existing records and states. |
| PUT | `/admin/shelves/{id}` | `location, capacity, available`. |
| DELETE | `/admin/shelves/{id}` | Retires an empty shelf without physically deleting history. |
| POST | `/admin/slots` | `date, startTime, endTime, capacity, available`. |
| PUT | `/admin/slots/{id}` | Same fields; times cannot be changed if the slot already has bookings. |
| DELETE | `/admin/slots/{id}` | Disables the slot while retaining existing bookings. |
| PUT | `/admin/calendar` | `date, working`. |
| GET | `/admin/logs` | Query: `from, to, actor, parcelId, action`. |
| GET | `/admin/logs.csv` | Same filters; downloads CSV. |
| GET | `/admin/summary` | `from, to` required; maximum range is thirty-two days. |
| GET | `/admin/metrics` | Popular slots, staff operation counts, and current process uptime. |
| GET | `/staff/dashboard` | Staff statistics. |
| GET | `/admin/mail` | Email queue status, without message bodies. |

Example slot request; replace the date with the actual service date:

```json
{"date":"2026-11-09","startTime":"10:00","endTime":"10:15","capacity":5,"available":true}
```

`available`, `working`, and `responded` are JSON booleans, not strings.
The `/admin/` endpoints in this section are available to administrators only.
CSV exports include protection against common formula injection.
Database errors do not expose SQL, connection details, or passwords.

## Current Limitations and Deployment

This is a local business version that still requires full team acceptance:

- C07 remains static; use C14 for live booking operations.
- QR-code generation is not implemented. The application does not generate valid booking pickup QR codes.
  The prototype's fake QR-code script does not run, and demo QR values in the database are not valid credentials.
- QR-code recognition is not implemented. Pickup QR codes cannot currently be scanned with a camera
  or recognized from uploaded images.
- Barcode recognition is not implemented. Parcel tracking numbers cannot currently be extracted
  from camera scans or uploaded images; intake and handover require manual tracking-number entry.
- The current handover flow uses staff verification of bookings and customer email,
  followed by manual tracking-number confirmation.
- OAuth login is not implemented.
- Actual SMTP sending and receipt still require configuration and validation.
- Language preferences are saved, and primary action buttons and notification titles are translated.
  Full localization of every field, business error, and date format is not complete.
- Staff metrics are operation counts. Without shift and working-hour data, a reliable utilization percentage is unavailable.
- `uptimeSeconds` measures the current process lifetime, not long-term availability.
- Twenty-user load testing, Safari compatibility, and full business acceptance are not complete.
  The system is not claimed to meet every SRS non-functional requirement.

Public deployment is not implemented. It requires a backend Dockerfile,
deployment-specific Compose configuration, Nginx, and HTTPS.
Before deployment, review image updates, provenance, and applicable Oracle licensing terms.
Connect the backend to `oracle:1521` through a private Docker network without publishing the database port.
Expose Nginx ports 80/443 only; do not expose the backend port directly to the public internet.

The network used by the database and backend must still allow the backend to reach the email service.
Generate independent server passwords or use a secrets management service instead of copying local `.secrets`.
Configure backups, restore verification, resource limits, log management, and image updates.
Validate authentication, role permissions, data isolation, and endpoint protection before going live.
On a new server, create tables with the migration scripts and import existing data from backups;
the image does not contain business records.

## Troubleshooting

| Symptom | Action |
|---|---|
| `Project Maven is missing` | Download and extract Maven into `.tools/` as described in First-Time Setup. |
| `javac` is missing or the Java version is incorrect | Install JDK 21 and check `JAVA_HOME` and PATH. |
| Docker commands fail | Start Docker Desktop and confirm Linux containers and a running engine. |
| Oracle first startup times out | Check `oracle.ps1 status` and container logs; retain the data volume. |
| Port 8081 is occupied | Stop the original service in its terminal, or choose another free port with `dev.ps1 -Port`. |
| Health check shows UP but business requests fail | Check the Oracle profile and confirm scripts 01, 04, 05, and 06 were applied. |
| Pages show only static sample data | Use the backend HTTP address and check the directory layout; do not open HTML files directly. |
| Demo accounts cannot log in | Confirm script 02 and account initialization were completed; use the local demo password or the account's changed password. |
| Registration codes do not arrive | Configure actual SMTP and inspect email queue status; the prototype's fixed code does not pass validation. |
| Database records remain after a restart | This is expected: records are retained in the Docker data volume. |
