# Software Requirements Specification (SRS)
**Project**: Parcel MU 88<br>
**Version**: 1.1 <br>
**Date**: 2026-10-29

## 1. Introduction

### 1.1 Purpose
This document specifies the software requirements of Parcel MU 88, a web based parcel pickup station management system. It is designed to solve the peak hour congestion and parcel traceability issues at small pickup stations.The system comprises three user facing applications: a user web application, a front desk staff console, and an administrator console and dashboard.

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
|QR code|A token linked to one booking and its parcels; it starts at most one pickup session. Completion, cancellation and expiry rules are defined in UC-04 and FR-22 |
|Overdue|Parcel not picked up by customer within 72 hours of its first status updating to Ready|
|Ready | A parcel is physically on a pickup shelf and has a valid shelf assignment that is available for booking. |
| Working day | A date counted according to the station's service calendar; the calendar and holidays require confirmation (DEC-05). |

### 1.4 Conventions

- "Shall" defines a verifiable obligation when a requirement is included in the agreed release scope. MoSCoW determines delivery priority: M must be delivered; S may be deferred by an explicit scope decision; C is optional. A deferred S or C item is not reported as implemented.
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
| Booking | Completed | Every linked parcel has a recorded handover. Transfer to an issue process alone does not mark the booking Completed; unresolved issue-session closure is pending DEC-01. |
| Booking | Cancelled | Cancelled before pickup; token and parcel reservations are revoked. |
| Booking | Expired / No-Show | The pickup window ended while the booking was still Scheduled. No-Show is the reporting classification of this expired booking. |
| Parcel | Awaiting Arrival | Customer pre-registered the tracking number; the physical parcel has not yet arrived at the station. |
| Parcel | Registered | Front-desk has received the parcel and recorded intake details; not yet shelved and not yet Ready. |
| Parcel | Ready | Shelved and potentially bookable, subject to reservation and issue checks. |
| Parcel | Being Released | Included in an active pickup session; handover has not yet been confirmed. |
| Parcel | In Storage | Moved from a pickup shelf to a recorded storage location; unavailable for self-service booking. |
| Parcel | Released | Handover confirmed and timestamp recorded. |
| Parcel | Overdue flag | Not handed over after 72  hours from first Ready. The flag can coexist with an open issue or storage status. |
| Parcel | Unmatched flag | The parcel has no customer association. This flag is separate from its Registered/Ready/In Storage lifecycle state. |
| Parcel | Issue flag | An open issue is linked to the parcel. Normal release is blocked except for the explicitly recorded damaged-parcel handover in UC-10. It can coexist with Overdue or In Storage. |
| Issue | Open → Under Investigation → Resolved → Closed | A report is created, investigated, resolved with a recorded outcome, and closed after that outcome is communicated. A progress update alone does not resolve or close it. |

## 2.3 Use Case Diagram

![UML DIAGRAM](./UML.png)

## 3. Use Case
### UC-01: Registration and Authentication

| Field | Value |
|---|---|
| **ID** | UC-01 |
| **Name** | Registration and Authentication |
| **Primary Actor** | Customer, Front-Desk and Adminstrator for login and logout only |
| **Preconditions** | None |
| **Main Flow** | 1. All roles open the shared login page.<br>2. Customer may select Register and enter name, email, student ID, password and confirmation.<br>3. System validates the fields and sends a six-digit email OTP.<br>4. Customer verifies the OTP; system creates the Customer account and returns to login with a success message.<br>5. Users submit email and password; on success the system opens the dashboard for their account role. Public registration cannot create Staff or Administrator accounts.<br>6. Logout ends the authenticated session and returns to login. Google/WeChat are optional branches only if FR-03/FR-04 are included in the release. |
| **Alternative Flows** | Invalid or whitespace-only required fields show inline errors. Duplicate email/student ID is rejected. Password must contain at least eight characters, not be whitespace-only, and match its confirmation. OTP expires after ten minutes; resend is available after 180 seconds and replaces the previous code. After three consecutive incorrect password attempts, the account is locked for fifteen minutes across devices. A successful login or expiry of the lock resets the failure counter; attempts during the lock do not extend it. Correct credentials cannot bypass an active lock. Additional OTP abuse limits are pending DEC-06. |
| **Postconditions** | Registration success: a verified Customer account exists and the login page is shown. Login success: an authenticated session exists and the role dashboard is shown. Failure: no successful session is created; a relevant error is displayed. |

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
| **Preconditions** | Customer is authenticated to view their own parcels, or Staff is authenticated and authorized to perform parcel lookup. Having a parcel is not a precondition; an empty result is valid. |
| **Main Flow** | **Customer** <br>1. Customer navigates to "My Parcels".<br> 2. System search all parcels linked to the customer.<br> 3. System displays the detail of all parcels including tracking number, description, current status and shelf location(if ready.)4. Customer taps on a parcel to see full details and status history.<br> **Front Desk staff**<br> 1. Staff opens Parcel View.<br>2. Authorized staff can search by customer ID or tracking number to look up that customer's matched parcels, and can also view Unmatched parcels.  |
| **Alternative Flows** | 2a. If no parcel is found, system display "No Parcel awaiting pickup" message. |
| **Postconditions** |  Parcel details and status are displayed. |

### UC-04: QR Code Pickup 

| Field | Value |
|---|---|
| **ID** | UC-04 |
| **Name** | QR Code Pickup |
| **Primary Actor** | Customer |
| **Secondary Actors** | Front-Desk Staff |
| **Preconditions** | For starting pickup: an authenticated/verified customer has a Scheduled booking and a valid QR token that has not started another pickup session. Continuing an existing In Progress session must not create a second session; its recovery interaction requires DEC-01. |
| **Main Flow** | 1. Customer presents the booking QR within its slot or fifteen-minute grace window.<br>2. System validates the token and customer identity and creates one pickup session.<br>3. Booking becomes In Progress; linked parcels become Being Released as applicable.<br>4. Customer inspects the parcels.<br>5. Customer or authorized Staff verifies each parcel barcode, or enters its tracking number when scanning fails, as allowed by FR-19. Record the acting identity; exact workstation ownership is pending DEC-02.<br>6. Each confirmed handover records Released and its timestamp and frees its physical shelf position.<br>7. Only after every linked parcel has recorded handover does the booking become Completed and its QR become invalid. Completing pickup does not reduce the slot booked count. |
| **Alternative Flows** | A Scheduled booking after the grace window becomes Expired/No-Show and its token is rejected. Invalid, cancelled, completed or expired tokens cannot start a session. A repeated scan must not create a second session or duplicate a handover. A wrong or already-confirmed parcel produces a clear error/status. Missing/damaged parcels follow UC-10 while unaffected parcels may be collected. Transferring a parcel to Issue alone does not count as handover or complete the booking. Session recovery and closure with unresolved issues remain pending DEC-01. |
| **Postconditions** | Successful full handover: all linked parcels have recorded handovers, booking is Completed and QR is invalid. Partial handover: confirmed parcels remain recorded; the booking is not falsely completed, and issue/session recovery follows DEC-01. |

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
| **Preconditions** | Authenticated users may save an account preference. Login/Register may offer an unauthenticated language selection for the current browser; this does not change another account preference. |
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
| **Main Flow** | 1. Staff receives parcel and opens the staff console.<br>2. Staff scans parcel barcode or manually enters the parcel's tracking number (barcode).<br>3. System checks if the number unexist; if new, staff enters parcel details: sender, description (optional).<br>4. System records register timestamp and staff member ID.<br>5. Staff check the shelf capacity.If has space, assigns a shelf location (e.g., A-01) via GUI .<br>6. System updates parcel status to "Ready".<br>7. Parcel is ready for booking (UC-02). |
| **Alternative Flows** | 3a. Tracking number already exists (including a customer-registered or Unmatched record): the system reuses that existing record and continues shelving, linking it to the customer where applicable; no incident form is raised. If no record matches the tracking number: create one Registered record with no customer_id and mark it Unmatched.<br>5a. No shelf location is available: the parcel remains in Registered status and the system prompts staff to free up capacity or wait; it is not marked Ready. |
| **Postconditions** | An existing or new parcel record is retained. With a valid shelf assignment it becomes Ready; without shelf capacity it remains Registered. Unmatched is retained until customer association is verified. |


### UC-08: View Booking List (Staff)

| Field | Value |
|---|---|
| **ID** | UC-08 |
| **Name** | View Booking List |
| **Primary Actor** | Front-Desk Staff |
| **Preconditions** | Staff is authenticated. |
| **Main Flow** | 1. Staff opens Today's Bookings.<br>2. Display bookings grouped by slot with booking count, parcel count, masked customer identifiers and no-show count.<br>3. Provide All, Upcoming, In Progress, Completed and No-Show filters. Upcoming is a display label for Scheduled, not a new stored booking state; groups may contain mixed states and must not be assigned an ambiguous single state.<br>4. Sort by slot start time ascending by default; expose ascending/descending time sorting separately from filtering.<br>5. Authorized Staff may expand a slot to view customer names and parcel details. Masked identifiers are used in the collapsed summary. |
| **Alternative Flows** | 2a. No bookings for today: system displays "No bookings scheduled." |
| **Postconditions** | Refresh every thirty seconds, show the last successful update time and preserve focus/filter/sort. On failure retain the previous result with a retry message. No data and no filter matches have distinct messages. |

### UC-09: Handle Overdue Parcels

| Field | Value |
|---|---|
| **ID** | UC-09 |
| **Name** | Handle Overdue Parcels |
| **Primary Actor** | Front-Desk Staff |
| **Secondary Actors** | Administrator |
| **Preconditions** | The parcel has not been handed over and at least seventy-two hours have elapsed since its first Ready timestamp. Moving or re-shelving does not reset that timestamp. |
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
| **Alternative Flows** | 2a. If the tracking number already belongs to the same customer, retain the existing record and display an already-registered message.<br>2b. If it matches an Unmatched parcel, associate only after the ownership check specified by DEC-07; clear the Unmatched flag and preserve its lifecycle/shelving state.<br>2c. If it belongs to another customer, reject reassignment without exposing that customer's details and offer an assisted enquiry path. |
| **Postconditions** | One unique parcel record is linked to the verified customer. A new expected parcel is Awaiting Arrival; matching an existing parcel does not regress its lifecycle state. |

### UC-13: Manage Shelf Locations and Time Slots


| Field | Value |
|---|---|
| **ID** | UC-13 |
| **Name** | Manage Shelf Locations and Time Slots |
| **Primary Actor** | Administrator |
| **Preconditions** | Administrator is authenticated. |
| **Main Flow** | 1. Administrator opens Slot Management or Shelf Management from Reports & Logs.<br>2. Shelf Management configures A-Z columns and 1-9 rows, default A-F by 1-5, and generates A-01 identifiers. Staff maps use the same configuration.<br>3. Slot Management displays one selected date, default today, in a table: Date, Start Time, End Time, Capacity, Booked, Actions.<br>4. Add/Edit opens a dialog; choose a date and fifteen-minute-aligned start time between 09:00 and 19:45. End time is automatically start+15 minutes. New capacity defaults to 50 and booked starts at zero; booked is read-only.<br>5. Validate required fields, non-negative integer capacity, past starts and duplicate/overlapping slots. Customer booking and rescheduling read the same slot definitions.<br>6. Delete opens a confirmation dialog identifying the slot; recheck booked on final confirmation and delete only if booked is zero. Cancelling the dialog changes nothing. |
| **Alternative Flows** | If booked is greater than zero, deletion is rejected even after confirmation. Capacity below booked is allowed with a warning: existing bookings remain and new availability is zero. Changes to date/start of booked slots require DEC-03; do not silently move customers. Shelf administrative unavailability differs from physical occupancy. Retiring/resizing occupied shelves must preserve existing assignments and history; conflict handling requires DEC-04. Saving errors retain the form and do not display success. |
| **Postconditions** | Shelf locations and time slots (with capacities) are persisted and reflected in UC-02 and UC-07. |


## 4. Specific Requirements

### 4.1 Functional Requirements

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
|FR-12|System shall allow automatically flag parcels that not picked up within 72 hours as "Overdue"|**M**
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

### 4.1.1 Additional and clarified functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-16A | Display an interactive Staff shelf map with horizontal A-Z columns, vertical 1-9 rows and A-01 identifiers. Occupied cells cannot be selected. Selecting an available cell fills the shelf field; valid manual input remains available. | M |
| FR-21A | Administrator can configure 1-26 columns and 1-9 rows, default 6 x 5, and generate shelf locations. Staff maps use the same layout. Existing assignments/history must not be silently discarded during resizing. | S |
| FR-21B | Shelf maps use red for occupied and grey for available, with a text legend and readable state labels. Physical occupancy derives from parcel assignment/handover/storage operations. Administrative blocking is a separate property, not a manual declaration that a parcel exists. | M |
| FR-23 | Customer can register a tracking number and view confirmation or a duplicate/error message. New records are Awaiting Arrival; existing records are reused according to UC-12 without unauthorized ownership transfer. | M |
| FR-24 | Support UC-10 issue reference, affected parcel/booking, description, available evidence, investigation history, outcome and communicated closure. Show progress or outcome within seven working days; calendar and evidence limits are DEC-05. | M |
| FR-25 | Support UC-11 audit filtering, chronological results, empty results, CSV export feedback, selectable report dates and metrics. This formalizes existing UC-11 scope; additional audit events/retention and metric formulas require DEC-08. | S |
| FR-26 | All roles use a shared login page and role-based destination. Only Customer self-registration is public; logout removes the active session. Show unauthenticated/role-mismatch navigation feedback. | M |
| FR-27 | Authenticated users can change password in a dialog containing current password, new password and confirmation. Valid password should be at least eight characters, non-whitespace content, and matching confirmation; show success/error and preserve `Cancel`. | M |
| FR-28 | Customer can open Notifications from Home and Menu. Display a readable unread indicator with the red dot, notification list, empty state and read state. Booking confirmation, cancellation, rescheduling and handover produce corresponding in-app feedback. | M |
| FR-29 | Required text fields reject empty/whitespace-only input. Optional descriptions may be empty. Email fields validate format. Associate errors with fields, translate them, preserve valid inputs on failure and prevent duplicate submissions while processing. | M |
| FR-30 | Staff can filter booking entries by All/Scheduled (Upcoming)/In Progress/Completed/No-Show, sort by start time, expand authorized details and see empty/error/update states as UC-08 specifies. This is separate from optional FR-17 dashboard analytics. | M |

### 4.1.2 Acceptance rules for existing requirements

| Related requirements | Acceptance rules |
|---|---|
| FR-01, FR-02, FR-20 | UC-01 defines registration order, six-digit OTP, 180-second resend, ten-minute validity and account-based fifteen-minute lock. Expiry is at the boundary, not one second later. Validation of email format is distinct from verification of email ownership. Exact additional abuse limits remain DEC-06. |
| FR-05, FR-06, UC-03 | Provide tracking/status/description/shelf and chronological history, search, clear-search and no-results states. Customers see their own records; authorized Staff may search customer ID/tracking and view Unmatched records. Partial versus exact matching is DEC-07. |
| FR-07, FR-08, UC-02 | Display seven dates including today using Asia/Hong_Kong and 24-hour time. Office hours are 09:00-20:00, with fifteen-minute slots ending no later than 20:00. Disable past/full slots and non-Ready parcels. Default slot capacity is 50 bookings; parcel count is displayed separately. Default operating dates contain 44 slots, whose later deletion must persist rather than be regenerated. Customer and Admin share the slot definition. |
| FR-08, FR-22 | Selection reserves capacity for five minutes and displays a countdown. Confirmation revalidates the slot and converts the hold without double-counting; expiry releases the hold. Confirmed booking increments booked; cancellation decrements it; rescheduling secures the destination before releasing the original, or retains the original on failure. Completed pickup does not decrement booked. Display remaining capacity clamped to zero, accounting for active holds. Refresh/abandon behavior and no-show capacity are DEC-09. |
| FR-22 | Manage Booking shows existing eligible bookings. Selecting one opens Change/Cancel/Back. Change shows date/time selection and final confirmation; Cancel shows an explicit confirmation. Neither action takes effect when dismissed. Eligibility ends at the slot end plus fifteen-minute grace window; an In Progress booking cannot use Scheduled cancellation. Notification and replacement-token policy are DEC-09. |
| FR-09, FR-10, FR-19 | QR display must distinguish Scheduled/In Progress/Invalid and provide unavailable/error states. A token starts at most one session. Do not mark all parcels handed over because one parcel was scanned. Cancellation/expiry revoke the token independently of normal all-parcel completion. Unresolved Issue/session recovery is DEC-01. |
| FR-11, FR-28, UC-05 | In-app read state and email delivery state are separate. Booking success remains valid if email fails; show sent/queued/failed wording matching the actual delivery state, not unconditional sent text. Reminder lead time and retry policy are DEC-06. Viewing notifications marks displayed messages read without marking unseen later arrivals read. |
| FR-12, FR-18, UC-09 | Show first Ready timestamp-derived overdue age, shelf/storage location, last contact and contact history. Staff records each contact and its result; escalate after two unsuccessful contact attempts. Customer sees a follow-up view. Contact spacing, response cutoff and customer reply controls are DEC-05. |
| FR-13, FR-14, FR-15 | Support English, Simplified Chinese and Traditional Chinese. Use stored account preference after login; for first-time preference use supported device language, otherwise English. Before login a browser preference may apply. Translate controls, dialogs, validation, dynamic dates and notifications without changing stored booking times. Bottom-page language menus open upward; Settings may use a dropdown and Customer dedicated page may use a single-choice list. |
| FR-21, UC-13 | Slot table uses real headers and separate Edit/Delete buttons with adaptive spacing. New slots have capacity 50 and booked zero. Deleted/changed slots affect Customer selection and confirmation validation. Booked slots cannot be deleted; lowering capacity retains existing bookings and shows a warning and zero availability. |
| NFR-06 | Customer Menu contains Settings, Home, Notifications, Book Pickup, QR Code Display, Pickup History and Feedback. Home provides My Parcels and booking access within two actions. Staff Dashboard has Check-in, Today's Bookings, Overdue, Issue Handling, QR Verification and Parcel Lookup. Admin Reports & Logs links to Slot and Shelf Management. |

### 4.2 Non-Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
|NFR-01 |With 20 users operating at the same time, 95% of requests for parcel status and booking pages shall complete within 3 seconds.  | **M**|
|NFR-02 |    The system shall return a result within 2 seconds for 95% of QR code and parcel barcode verification requests, measured from when the system receives the request. | **M** |  
|NFR-03 | Passwords shall be stored using secure password hashing and shall not be stored as plain text. | **M**  |
|NFR-04 | Customers shall not be able to access another customer’s data by changing a URL or parcel ID. Logs shall not contain passwords, OTPs, or usable QR tokens. | **M**  |
|NFR-05 | Confirmed bookings, handover records, and issue records shall remain available after a system restart. Email delivery failures shall not remove confirmed bookings. | **M** |  
|NFR-06 | Customers should be able to open My Parcels or Book Pickup from the home page within two clicks. At least four out of five first-time users should be able to complete a booking within 2 minutes without guidance. | **S** |
|NFR-07 | The system shall be tested on the latest stable version of Chrome and on Safari 16+ as specified in Section 4.3. At screen widths of 360px and 1366px, the customer interface shall allow parcel enquiries and bookings without overlapping main buttons.| **M**  |
| NFR-08 |The database should be backed up daily and should be recoverable from a backup within 30 minutes. | **S**  |

### 4.2.1 Additional UI quality requirements
| ID | Requirement | Priority |
|---|---|---|
| NFR-09 | At Staff viewports 768x1024, 1024x768 and 1366x900 and Admin viewports 1024x768 and 1366x900, controls shall not overlap. Wide tables may scroll inside their container; actions remain reachable. Customer retains NFR-07 sizes. | S |
| NFR-10 | Menus/forms/dialogs shall support keyboard operation, visible focus, associated labels/errors, Escape dismissal where safe, focus return, readable state labels and non-colour-only status. Primary touch controls should be at least 44x44 CSS pixels. | S |
| NFR-11 | Booking and rescheduling shall revalidate current slot availability on confirmation and preserve the original booking on failure. Frontend validation complements, and does not replace, authoritative concurrency enforcement in FR-08. | M |
| NFR-12 | Dates, booking boundaries and displayed times shall use Hong_Kong and 24-hour time independent of device timezone; changing UI language must not alter the underlying instant. | M |
| NFR-13 | Data views shall distinguish loading, empty, success, failure and retry; show session-expired feedback; retain recoverable input on failure and avoid premature success messages. | S |

### 4.3 External Interface Requirements

| Interface | Type | Specification |
|---|---|---|
| **Customer App** | User Interface | Responsive web UI; primary actions (book, view status) within 2 taps. Support latest stable Chrome and Safari 16+. |
| **Staff Console** | User Interface | Tablet/desktop; large touch targets; Support latest stable Chrome and Safari 16+. |
| **Admin Dashboard** | User Interface | Web-based; tabular views of logs and metrics; export to CSV. |
| **Email Notification Service** | Software Integration | Email provider interface for OTP, booking, parcel, and issue messages. SMS and push integrations are not required by the current email-based scope. |
|**QR Code/ Barcode scanner**|Hareware Interface |Station scanner submits booking QR tokens and parcel barcode input. It shall distinguish token validation from parcel handover input and bind confirmation. Manual parcel tracking-number entry is available when barcode reading fails.|
