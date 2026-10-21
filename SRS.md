# Software Reuqirement Specifications (SRS)

**Project**: Parcel MU 88<br>
**Version**: 1.0<br>
**Date**: 2026-10-06



## 1. Introduction

### 1.1 Purpose
This document specifies the software requirements of Parcel MU 88, a web based parcel pickup station management system. It designed to solvee the peak hour congestion and 
parcel traceability issues at small pickup stations.The system comprises three user facing applications: a user web application, a front desk staff console, and an administrator console and dashboard.

### 1.2 Scope

**In Scope:**
- Customer registration, email verfication and authentication;staff and administrator authentication.
- Parcel status tracking
- A shelf location display
- Time slot booking with real time capacity
- QR code pickup verification
- Overdue parcel handling and notification
- Parcel pickup remider notificarion
- Parcel registration and shelf assignment by front-desk staff.
- Adminstrative reporting and system monitoring
- Staff booking lists and overdue parcel follow-up.
- Missing or damaged parcel reporting, investigation, and customer updates.
- Administrator management of shelf locations and pickup time slots.
- Aduit logs, csv exports and operational reports
- Language preferences for customers, staff, and administrators.

### 1.3 Definitions

|Term|Definition|
| ---|---|
|Parcel| A package waiting for pick up|
|Time slot|A 15 minutes slot for customer pick up|
|Pickup grace window|A 15-minute period after a time slot ends in which a booked customer may still check in without being treated as expired.|
|Booking|A customer's reservation of a time slot for parcel pickup |
|QR code|A single-use code linked to a booking and parcel |
|Overdue|Parcel not picked up by customer within 72 hours of its first status updating to Ready|
|Ready | A parcel is physically on a pickup shelf and has a valid shelf assignment that is available for booking. |
| Working day | A date counted according to the station's service calendar.
### 1.4 Conventions

- "Shall" marks a mandatory requirement.
- "Should" marks a strong but not necessary requirement
- "May" marks a option requirement
- Priority classification: **M** = Must have, **S** = Should have, **C** = Could have (MoSCoW method).
- Use case IDs follow pattern UC-NN; functional requirement IDs are FR-NN; non-functional are NFR-NN.(NN refer to variable)

## 2. Description

### 2.1 Stakeholders and characteristics
| Actor | Motivation | Techical skill|
|---|---|---|
|Customer| Avoid waiting in line when picking up |Low|
| Frontend staff|Faster pickup process, parcel management effectively|Low - Medium|
|Administrator  |Manage shelf locations and time slots, aduit operations, generate reports|High|

### 2.2 State Definitions

| Object | State or flag | Meaning |
|---|---|---|
| Booking | Scheduled | Confirmed booking; pickup has not started. |
| Booking | In Progress | A valid QR scan has started its pickup session. |
| Booking | Completed | Every linked parcel has a recorded handover or has been transferred to an issue process. |
| Booking | Cancelled | Cancelled before pickup; token and parcel reservations are revoked. |
| Booking | Expired / No-Show | The pickup window ended while the booking was still Scheduled. No-Show is the reporting classification of this expired booking. |
| Parcel | Awaiting Arrival | Customer pre-registered the tracking number; the physical parcel has not yet arrived at the station. |
| Parcel | Registered | Front-desk has received the parcel and recorded intake details; not yet shelved and not yet Ready. |
| Parcel | Ready | Shelved and potentially bookable, subject to reservation and issue checks. |
| Parcel | Being Released | Included in an active pickup session; handover has not yet been confirmed. |
| Parcel | In Storage | Moved from a pickup shelf to a recorded storage location; unavailable for self-service booking. |
| Parcel | Released | Handover confirmed and timestamp recorded. |
| Parcel | Overdue flag | Not handed over after 72  hours from first Ready. The flag can coexist with an open issue or storage status. |
| Parcel | Unmatched | A parcel that scan from the front desk but not yet linked to a customer account. |
| Issue | Open → Under Investigation → Resolved → Closed | A report is created, investigated, resolved with a recorded outcome, and closed after that outcome is communicated. A progress update alone does not resolve or close it. |

## 2.3 Use Case Diagram
![UML DIAGRAM](./UML.png)

## 3. Use Case
### 1. UC-01: Registration and Authentication

| Field | Value |
|---|---|
| **ID** | UC-01 |
| **Name** | Registration and Authentication |
| **Primary Actor** | Customer, Front-Desk and Adminstrator for login and logout only |
| **Preconditions** | None |
| **Main Flow** | **Customer**<br> 1. User opens the customer app.<br>2. User selects "Register" or "Log In".<br>3. For registration: user enters email or select google/Wechat login; system sends OTP via email.<br>4. User enters OTP to verify contact.<br>5. User sets a password.<br>6. System creates account and displays home screen.<br>For login: user enters email and password; system authenticates and displays home screen. <br>**Staff and Administrator** <br> 1. Front Desk Staff and administrator enter email and password login.<br>2. System opens the interface for their role. |
| **Alternative Flows** | 3a. OTP expires after 10 minutes; user must request new one.<br>Login: after 3 consecutive failed login attempts, the system locks the account for 15 minutes. |
| **Postconditions** | Success: user is authenticated, account persists, home screen displayed.<br>Failure: user remains on login screen; error message shown. |


### UC-02: Book Time Slot
| Field | Value |
|---|---|
| **ID** | UC-02 |
| **Name** | Book Time slot |
| **Primary Actor** | Customer |
| **Preconditions** | Customer is authenticated.Customer has at lest on parcel with "Ready" status(Ready for pick up)in the system.|
| **Main Flow** | 1. Customer navigates to "Book Pickup".<br> 2. System display current date time slot.(E.g. 10:00 - 10:15, 14:15-14:30) with remaining capacity shown (6 lefts).<br> 3. Customer choose the time slot. 4. The system locks and reserves it for 5 minutes.<br> 5. After customer confirm, system persists booking.<br>6. System shows and send the booking confirmation via email.The confirmation including the time, shelf location and QR code.|
| **Alternative Flows** | 2a. If no slots available for current day, system offers the next available date.<br>4b. Customer selects "See all time slots this week": system displays 7-day view with occupancy forecasts. |
| **Postconditions** |  Booking is persisted; QR code is generated; notification is sent. |


### UC-03: Check parcel status and Shelf location
| Field | Value |
|---|---|
| **ID** | UC-03 |
| **Name** | Check parcel status and Shelf location |
| **Primary Actor** | Customer, Front Desk staff |
| **Preconditions** | Customer is authenticated.Customer has at lest on parcel in the system.|
| **Main Flow** | **Customer** <br>1. Customer navigates to "My Parcels".<br> 2. System search all parcels linked to the customer.<br> 3. System displays the detail of all parcels including tracking number, description, current status and shelf location(if ready.)4. Customer taps on a parcel to see full details and status history.<br> **Front Desk staff**<br> 1. Staff opens Parcel View.<br>2. Authorized staff can search by customer ID or tracking number to look up that customer's matched parcels, and can also view Unmatched parcels.  |
| **Alternative Flows** | 2a. If no parcel is found, system display "No Parcel awaiting pickup" message. |
| **Postconditions** |  Parcel details and status are displayed. |


### UC-04 OR code Pickup 
| Field | Value |
|---|---|
| **ID** | UC-04 |
| **Name** | QR Code Pickup |
| **Primary Actor** | Customer |
| **Secondary Actors** | Front-Desk Staff |
| **Preconditions** | Customer has an active booking and valid QR code that is not yet scanned. |
| **Main Flow** | 1. Customer arrives at pickup station within the booked time slot or its 15-minute pickup grace window.<br>2. Customer opens the web application or email and displays QR code to scanner.<br>3. Scanner scans the QR code.<br>4. System verifies the QR code, retrieves linked parcels, and checks customer identity (matching email).<br>5. System marks booking as "In Progress"; parcels' status changes to "Being Released".<br>6. Customer retrieves parcels from shelf and performs a inspection.<br>7. Customer confirms by scanning the parcel barcodes; if a barcode cannot be scanned, the customer may enter the tracking number manually.<br>8. System marks parcels as "Released"; QR code is invalidated. <br>9. Customer leaves; booking is closed. |
| **Alternative Flows** | 1a. Customer arrives after the pickup grace window (i.e., more than 15 minutes after the booked time slot ends): system displays "Slot expired" and offers to rebook.<br>4a. QR code is expired or invalid: system rejects scan.<br>6a. Parcel is missing or damaged: Customer reports the issue to front-desk staff through UC-10. The affected parcel is flagged as "Issue". Customer may continue collecting unaffected parcels. |
| **Postconditions** | Parcels are released to customer; delivery logged with timestamp; booking closed; QR code is invalidated. |


### UC-05: Receive Notifications

| Field | Value |
|---|---|
| **ID** | UC-05 |
| **Name** | Receive Notifications |
| **Primary Actor** | Customer |
| **Preconditions** | Customer contact (email) is verified. |
| **Main Flow** | System triggers notifications at key parcel lifecycle events:<br>1. "Parcel Arrived" – when the front desk receives and registers the parcel (status becomes Registered).<br>2. "Ready for Pickup" – when staff shelf the parcel and mark it Ready with a shelf location.<br>3. "Booking Confirmed" – when customer books a time slot (UC-02).<br>4. "Booking Reminder" – sent before the booked time slot begins.<br>5. "Pickup Overdue" – if parcel is not picked up by end of overdue window (UC-09). |
| **Alternative Flows** | None |
| **Postconditions** | Notification is sent via Email; delivery logged. |


### UC-06: Set Language Preference

| Field | Value |
|---|---|
| **ID** | UC-06 |
| **Name** | Set Language Preference |
| **Primary Actor** | Customer, Front-Desk Staff, Adminstrator |
| **Preconditions** | User is authenticated. |
| **Main Flow** | 1. User navigates to Setting.<br>2. User selects "Language".<br>3. System displays language options: English, 简体中文 (Simplified Chinese), 繁體中文 (Traditional Chinese).<br>4. User selects preferred language; system updates the setting and displays confirmation message in the chosen language.<br>5. System re-renders the UI, all labels, buttons, messages, and date/time formats in the selected language.<br>6. Preference is persisted; subsequent logins use the saved language. |
| **Alternative Flows** | 3a. Browser/device language is detected automatically on first login 3b. system pre-selects matching language if available, otherwise defaults to English. |
| **Postconditions** | User's language preference is saved; UI is re-rendered in selected language. |


### UC-07: Parcel register and Shelving

| Field | Value |
|---|---|
| **ID** | UC-07 |
| **Name** | Parcel register and Shelving |
| **Primary Actor** | Front-Desk Staff |
| **Preconditions** | Staff is authenticated; a physical parcel has arrived at the station. |
| **Main Flow** | 1. Staff receives parcel and opens the staff console.<br>2. Staff scans parcel barcode or manually enters the parcel's tracking number (barcode).<br>3. System checks if the number unexist; if new, staff enters parcel details: sender, description (optional).<br>4. System records register timestamp and staff member ID.<br>5. Staff check the shelf capacity.If has space, assigns a shelf location (e.g., A-3-12) via GUI .<br>6. System updates parcel status to "Ready".<br>7. Parcel is ready for booking (UC-02). |
| **Alternative Flows** | 3a. Tracking number already exists (including a customer-registered or Unmatched record): the system reuses that existing record and continues shelving, linking it to the customer where applicable; no incident form is raised. If no record matches the tracking number: create one Registered record with no customer_id and mark it Unmatched.<br>5a. No shelf location is available: the parcel remains in Registered status and the system prompts staff to free up capacity or wait; it is not marked Ready. |
| **Postconditions** | Parcel record created, shelf location assigned, status set to "Ready". |


### UC-08: View Booking List (Staff)

| Field | Value |
|---|---|
| **ID** | UC-08 |
| **Name** | View Booking List |
| **Primary Actor** | Front-Desk Staff |
| **Preconditions** | Staff is authenticated. |
| **Main Flow** | 1. Staff navigates to "Today's Bookings" on the staff console.<br>2. System displays a table of all bookings for the current date, grouped by time slot:<br>   - Time slot (e.g., 10:00–10:15)<br>   - Number of bookings<br>   - Customers booked (anonymized: phone last 4 digits or initials)<br>   - Associated parcel count<br>   - Current no-show count (bookings whose pickup window ended without arrival)<br>3. Staff can filter by slot status (Upcoming, In Progress, Completed, No-Show).<br>4. Staff taps on a slot to expand and see customer names and parcel details. |
| **Alternative Flows** | 2a. No bookings for today: system displays "No bookings scheduled." |
| **Postconditions** | Booking dashboard is displayed and refreshes every 30 seconds. |


### UC-09: Handle Overdue Parcels

| Field | Value |
|---|---|
| **ID** | UC-09 |
| **Name** | Handle Overdue Parcels |
| **Primary Actor** | Front-Desk Staff |
| **Secondary Actors** | Administrator |
| **Preconditions** | A parcel has been shelved for more than 72 hours. |
| **Main Flow** | 1. System identifies overdue parcels and flags them automatically.<br>2. Staff console displays an "Overdue Parcels" section showing details.<br>3. Staff reviews overdue list: tracking number, shelf location, days overdue, last notification date.<br>4. Staff attempts to contact customer via email.<br>5. If customer responds and confirms pickup, staff offers an immediate time slot.<br>6. If no response after two contact attempts, staff escalates to the Administrator and moves the parcels from the shelf to the storage room.<br>7. System logs all contact actions with timestamps and remove the shlf location. |
| **Alternative Flows** | 4a. Customer confirms pickup: UC-03 and UC-04 flow is triggered.<br>5a. Parcel is marked for "Remove from shelf" |
| **Postconditions** | Overdue parcel is either picked up or moved to storage room; all contact attempts are logged. |


### UC-10 Report Missing or Damaged Parcel

| Field | Value |
|---|---|
| **ID** | UC-10 |
| **Name** | Report Missing or Damaged Parcel |
| **Primary Actor** | Customer |
| **Secondary Actor** | Front-Desk Staff |
| **Preconditions** | Customer has an active pickup booking and discovers that a linked parcel is missing or damaged during pickup. |
| **Main Flow** | 1. Customer reports the missing or damaged parcel to front-desk staff before confirming its release.<br>2. Staff retrieves the booking and verifies the affected parcel details.<br>3. Staff records the issue type, customer’s description, and available evidence, such as photographs of damage.<br>4. System creates an issue record with a reference number and timestamp, linked to the booking and affected parcel.<br>5. System flags the affected parcel as "Issue" and prevents it from being marked as “Released” through the normal pickup flow.<br>6. Staff explains the next steps. System sends the customer an acknowledgment containing the issue reference number.<br>7. Staff investigates the issue and records findings in the system.<br>8. Staff provides the customer with the investigation outcome or a progress update within 7 working days of the report.<br>9. Once the resolution is recorded and communicated to the customer, staff closes the issue. |
| **Alternative Flows** | 2a. Staff locates the missing parcel before an issue is created: customer resumes UC-04.<br>5a. Customer chooses to collect the damaged parcel: staff records the customer’s decision and the parcel handover; the damage issue remains open for investigation.<br>8a. Investigation is not completed within 7 working days: staff provides a progress update and a revised expected response date; the issue remains open. |
| **Postconditions** | The reported issue, evidence, and investigation history are recorded. The affected parcel’s status reflects whether it was handed over to the customer. The customer receives an outcome or progress update within 7 working days. |

### UC-11: Query Logs and Reports

| Field | Value |
|---|---|
| **ID** | UC-11 |
| **Name** | Query Logs and Reports |
| **Primary Actor** | Administrator |
| **Preconditions** | Administrator is authenticated. |
| **Main Flow** | 1. Administrator navigates to "Reports & Logs" dashboard.<br>2. System displays options: Audit Log, Daily Summary, Performance Metrics.<br>**Audit Log:**<br>   a. Admin filters by date range, actor (customer/staff), parcel ID, or action type.<br>   b. System returns chronological log: timestamp, actor, action, parcel ID, status before/after, shelf location.<br>   c. Admin can export as CSV<br>**Daily Summary:**<br>   a. Admin selects date(s).<br>   b. System displays: total parcels intake, total bookings, no-show rate, average pickup time, overdue count, incidents reported.<br>**Performance Metrics:**<br>   a. System displays: peak hours, busiest time slots, staff utilization, system uptime. |
| **Alternative Flows** | 2a. No logs found for selected filters: system displays "No records found." |
| **Postconditions** | Report is generated and displayed; export succeeds. |

### UC-12: Register Tracking Number

| Field | Value |
|---|---|
| **ID** | UC-12 |
| **Name** | Register Tracking Number | 
| **Primary Actor** | Customer | 
| **Preconditions** | Customer is authenticated. | 
| **Main Flow** | 1. Customer opens Register Tracking Number and enters the parcel tracking number.<br>2. The system checks that the input is not empty and looks for an existing parcel record.<br>3. If no record exists, create one linked to the customer_id, with Awaiting Arrival status and a tracking-number registration timestamp.<br>4. Show confirmation. The record is visible in My Parcels but cannot be booked until the physical parcel arrives and is Ready. |
| **Alternative Flows** | 2a. The number already belongs to this customer. <br> 2b. The number matches an Unmatched parcel: link that existing record to the customer id, clear its Unmatched status, and set its status to Registered if it has not yet been shelved (otherwise keep its current shelving status). |
| **Postconditions** | The unique parcel record is linked to the customer. New expected parcels are Awaiting Arrival. 

### UC-13: Manage Shelf Locations and Time Slots

| Field | Value |
|---|---|
| **ID** | UC-13 |
| **Name** | Manage Shelf Locations and Time Slots |
| **Primary Actor** | Administrator |
| **Preconditions** | Administrator is authenticated. |
| **Main Flow** | 1. Administrator navigates to "Shelf & Slots" management.<br>2. **Shelf locations:** Administrator creates, edits, or retires unique shelf locations (e.g., A-3-12) and marks each as available or unavailable for booking.<br>3. **Time slots:** Administrator defines the 15-minute time slot list and edits the capacity (maximum bookings) for each slot.<br>4. System validates that shelf locations are unique and that capacities are non-negative.<br>5. System saves the changes and applies them to booking (UC-02) and shelving (UC-07) flows. |
| **Alternative Flows** | 2a. Administrator marks a shelf location unavailable: the system prevents new bookings from referencing it while keeping existing assignments valid.<br>3a. Capacity is reduced below the number of existing bookings in a slot: the system keeps existing bookings and applies the new capacity to future bookings only. |
| **Postconditions** | Shelf locations and time slots (with capacities) are persisted and reflected in UC-02 and UC-07. |

## 4. Specific Requirements

### 4.1 Fucntional Requirements
| ID | Requirement | Priority | 
|---|---|---|
|FR-01|System shall support customer registration via email with OTP verification|**M**|
|FR-02|System shall lock an account for 15 minutes after 3 consecutive failed login.|**M**|
|FR-03|System may allow customer to register or login using their Google account via the "Continue with Google" button |**C**|
|FR-04|System may allow customer to register or login using their Wechat account via a WeChat OAuth QR code for the customer to scan. |**C**|
|FR-05|System shall display all parcels linked to a logged-in customer, including tracking number, status, description, shelf location, status history.|**M**|
|FR-06|System shall allow customer to serch their parcel by tracking number.|**S**|
|FR-07|System shall allow customer to book a available time slot(15 minutes) . The time slots shall show current remaining booking capacity for today and a seven-day view. |**M**|
|FR-08|System shall set a maximum capacity limit per time slot on how many bookings are allowed per time slot, and use a concurrency safeguard to prevent overbooking.Completing pickup shall not reopen the same slot's booked capacity|**M**|
|FR-09|System shall generate a single-use QR code for each booking immediately after the booking is confirmed (within 1 minute).|**M**|
|FR-10|System shall invalidate a QR code once the booking's linked parcels are released (handover confirmed), and shall reject any re-scan of an already-used QR code to prevent re-use.|**M**|
|FR-11|System shall send email notifications to the customer: Parcel Arrived, Ready for Pickup, Booking Confirmed, Booking Reminder (before the booked time slot begins), and Pickup Overdue.|**M**|
|FR-12|System shall allow automatically flag parcels that not picked up within 72 hours as "Overdue"|**M**|
|FR-13|System shall allow users (customer, staff, administrator) to select their preferred language in settings: English, Simplified Chinese, Traditional Chinese (drop-down menu).|**S**|
| FR-14 | System shall persist language preference to user account and apply it consistently across all UI screens, messages, date/time formats, and notifications. | **S** |
| FR-15 | System shall detect browser or device language on first login and pre-select the matching language option if available; default to English if no match. | **S** |
|FR-16|System shall allow staff to register a parcel by scanning barcode or manually entering its tracking number and assigning  a shelf location.Staff id and timestamp should also be record for tracking|**M**|
|FR-17|System can display a dashboard showing days booking including top 3 booking time shot, number of full time slot.|**C**|
|FR-18|System shall provide a contact and follow up window for customer to track their all overdue parcels.Contact message and contact attempts should be recorded|**M**|
|FR-19| System shall allow both staff and customer to verify parcel handover by scanning the parcel barcode; if the barcode cannot be scanned, manual tracking-number entry shall be allowed. |**M**|
|FR-20|The system shall expire an email verification OTP 10 minutes|**S**|
| FR-21 | The system shall allow adminstrator create edit unique shelf locations, time slot list and edit their capacity/availability.| **S** |
| FR-22 | The system shall let customers cancel or reschedule their Scheduled booking at any time before the booked time slot (including its 15-minute pickup grace window) ends; once that window ends the booking becomes Expired/No-Show. Cancellation shall revoke the QR and release reservations.|**M**|

### 4.2 Non-Functional Requirements
| ID | Requirement | Priority |
|---|---|---|
|NFR-01 |With 20 users operating at the same time, 95% of requests for parcel status and booking pages shall complete within 3 seconds.  | **M**|
|NFR-02 |    The system shall return a result within 2 seconds for 95% of QR code and parcel barcode verification requests, measured from when the system receives the request. | **M**  
|NFR-03 | Passwords shall be stored using secure password hashing and shall not be stored as plain text. | **M**  |
|NFR-04 | Customers shall not be able to access another customer’s data by changing a URL or parcel ID. Logs shall not contain passwords, OTPs, or usable QR tokens. | **M**  |
|NFR-05 | Confirmed bookings, handover records, and issue records shall remain available after a system restart. Email delivery failures shall not remove confirmed bookings. | **M**  
|NFR-06 | Customers should be able to open My Parcels or Book Pickup from the home page within two clicks. At least four out of five first-time users should be able to complete a booking within 2 minutes without guidance. | **S** |
|NFR-07 | The system shall be tested on the latest stable version of Chrome and on Safari 16+ as specified in Section 4.3. At screen widths of 360px and 1366px, the customer interface shall allow parcel enquiries and bookings without overlapping main buttons.| **M**  |
| NFR-08 |The database should be backed up daily and should be recoverable from a backup within 30 minutes. | **S**  |

### 4.3 External Interface Requirements

| Interface | Type | Specification |
|---|---|---|
| **Customer App** | User Interface | Responsive web UI; primary actions (book, view status) within 2 taps. Support latest stable Chrome and Safari 16+. |
| **Staff Console** | User Interface | Tablet/desktop; large touch targets; Support latest stable Chrome and Safari 16+. |
| **Admin Dashboard** | User Interface | Web-based; tabular views of logs and metrics; export to CSV. |
| **Email Notification Service** | Software Integration | Email provider interface for OTP, booking, parcel, and issue messages. SMS and push integrations are not required by the current email-based scope. |
|**QR Code/ Barcode scanner**|Hareware Interface |Station scanner submits booking QR tokens and parcel barcode input. It shall distinguish token validation from parcel handover input and bind confirmation. Manual parcel tracking-number entry is available when barcode reading fails.|

