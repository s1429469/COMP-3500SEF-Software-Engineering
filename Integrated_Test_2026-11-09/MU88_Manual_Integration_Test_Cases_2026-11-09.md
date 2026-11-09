# MU88 Parcel Manual Integration Test Cases

**Test date:** 9 November 2026  
**Tester:** Group testing member  
**Environment:** Local Docker environment with connected web application and database  
**Test data:** 23 simulated database records

## Test Scope

This report records black-box manual testing of the Customer, Staff and Admin functions. The source code was not reviewed because the complete application depends on the local Docker environment and could not be fully uploaded to GitHub.

**Status definitions:**

- **Pass:** The observed result matched the expected result.
- **Fail:** The function ran, but the result did not match the expected result.
- **Blocked:** An unfinished dependency prevented the complete test.

## Customer Test Cases

| ID | Test case and steps | Expected result | Actual result | Status | Evidence |
|---|---|---|---|---|---|
| C-01 | Register a Customer account and request an email verification code. | The code is sent to the registered email address. | A code was created in `MAIL_QUEUE`, but its status remained `Pending`; no email was received. | **Fail** | [Verification screen](evidence/01-verification-screen.png), [database queue](evidence/02-code-in-database-queue.png) |
| C-02 | Select another language from the language control. | The interface changes to the selected language. | The language control is displayed, but changing it does not change the interface language. | **Fail** | Manual observation |
| C-03 | As a Customer, enter a personal tracking number and parcel description, then submit. | The parcel is added to the Customer account with status `Awaiting Arrival`. | Tracking number `69536702396` was added and displayed as `Awaiting Arrival`. | **Pass** | [Registered parcel](evidence/03-registered-parcel.png) |
| C-04 | After Staff has processed the parcel, open Customer Notifications. | The Customer receives arrival and ready-for-pickup notices. | Both notices were displayed, including shelf `B-1-01`. | **Pass** | [Arrival notification](evidence/04-arrival-notification.png) |
| C-05 | Open Book Pickup before and after Admin creates a future slot. | Only future slots enabled by Admin are available to the Customer. | Unconfigured slots were unavailable; the Admin-created `17:30-17:45` slot became selectable. | **Pass** | [Customer slot selection](evidence/13-customer-slot-selection.png) |
| C-06 | Select parcel `69536702396`, select the available slot and confirm the booking. | A booking is created and becomes visible to Customer and Staff. | Booking `101` was created for `17:30-17:45` and appeared in Staff Today's Bookings. | **Pass** | [Manage booking](evidence/16-manage-booking.png), [Staff booking](evidence/17-staff-booking-visible.png) |
| C-07 | Open the booking confirmation and management page after completing C-06. | The current tracking number, date, time and booking status are displayed. | Tracking `69536702396`, date `2026-11-09`, time `17:30-17:45` and status `Scheduled` were displayed correctly. | **Pass** | [Booking record](evidence/16-manage-booking.png) |
| C-08 | Select **View QR Code** after booking. | A QR code linked to booking `101` is generated. | The page displayed `QR generation is not enabled` and no QR code was produced. | **Fail** | [QR disabled](evidence/15-qr-generation-disabled.png) |
| C-09 | Try to report an issue before parcel pickup. | Reporting is unavailable because only issues discovered during pickup are in scope; logistics issues are excluded. | The Report Issue action remained unavailable before pickup. | **Pass** | [Registered parcel](evidence/03-registered-parcel.png) |
| C-10 | After Staff scans the parcel and before confirming handover, attempt to submit a pickup issue. | An issue discovered during pickup can be submitted between scanning and handover confirmation. | The issue submission test was not completed successfully, so availability could not be confirmed. This result is unrelated to QR generation. | **Blocked** | Manual observation |
| C-11 | Open Manage Booking, choose **Reschedule**, and select another pickup time. | The pickup time is updated while the parcel remains on its existing shelf. | The pickup time was changed successfully, and the parcel remained on the same shelf. | **Pass** | Manual observation |

## Staff Test Cases

| ID | Test case and steps | Expected result | Actual result | Status | Evidence |
|---|---|---|---|---|---|
| S-01 | Check whether a Staff user can self-register, then sign in with a provided Staff account. | Staff accounts are supplied by the system and cannot self-register. | No Staff self-registration was available; the provided account could sign in. | **Pass** | Manual observation |
| S-02 | Sign in and open Dashboard and Parcels. | Staff can access the dashboard and view the available parcel records. | Dashboard opened and simulated parcel records were listed. | **Pass** | [Parcel list](evidence/05-staff-parcel-list.png) |
| S-03 | Receive a parcel and assign a shelf. | Staff can select only vacant shelves enabled by Admin. | The shelf selection followed Admin availability and allowed a vacant shelf to be assigned. | **Pass** | [Parcel details](evidence/06-staff-parcel-details.png) |
| S-04 | Select **Details** for a parcel. | Parcel status, owner, shelf and event history are displayed. | Parcel details and the status history were displayed correctly. | **Pass** | [Parcel details](evidence/06-staff-parcel-details.png) |
| S-05 | Open Overdue Parcels, enter a contact note and save it. | The contact is saved, the Customer receives the note and an audit record is created. | The note appeared in Customer Notifications and `Overdue contact recorded` appeared in the Audit Log. | **Pass** | [Contact](evidence/07-overdue-contact.png), [notification](evidence/08-customer-contact-notification.png), [audit log](evidence/09-audit-log.png) |
| S-06 | Open Today's Bookings after the Customer completes C-06. | The scheduled booking and its parcel are displayed. | Booking `101` and one parcel were displayed under `17:30-17:45`. | **Pass** | [Staff booking](evidence/17-staff-booking-visible.png) |
| S-07 | Scan the Customer QR code and complete handover. | Staff verifies the QR code and completes pickup. | QR scanning was not enabled. Booking details could be viewed manually, but QR-based pickup could not be completed. | **Blocked** | [Manual pickup](evidence/18-manual-pickup.png) |
| S-08 | Open Issue Handling for an issue submitted after scanning and before handover confirmation. | Staff can review and resolve the real pickup issue. | C-10 did not successfully create a test issue, so the Staff handling stage could not be verified. | **Blocked** | Depends on C-10 |

## Admin Test Cases

| ID | Test case and steps | Expected result | Actual result | Status | Evidence |
|---|---|---|---|---|---|
| A-01 | Add a pickup slot with a past time, then add one with a future time. | Past times are rejected; a valid future slot is saved and becomes selectable by Customers. | The past time could not be selected. The future `17:30-17:45` slot with capacity `8` was saved and became available. | **Pass** | [Admin slot](evidence/12-admin-slot-created.png), [Customer selection](evidence/13-customer-slot-selection.png) |
| A-02 | Change Admin name and phone, save, sign out and sign in again. | Updated details remain after a new login. | The new name and phone were retained after login. | **Pass** | [Settings update](evidence/10-admin-settings-update.png) |
| A-03 | Change the Admin password, sign out and sign in with the new password. | The password is updated and the new password works. | The password change and subsequent login succeeded. | **Pass** | [Password change](evidence/11-admin-password-change.png) |
| A-04 | Compare Daily Summary before and after another parcel becomes overdue. | The overdue count increases to reflect the new overdue parcel. | The overdue count changed from `1` to `2`. | **Pass** | [Before](evidence/19-overdue-count-before.png), [after](evidence/20-overdue-count-after.png) |

## Result Summary

| Result | Count |
|---|---:|
| Pass | 18 |
| Fail | 3 |
| Blocked | 3 |
| **Total** | **24** |

## Main Defects and Required Actions

1. **Email verification:** Connect the mail service and change queued verification messages from `Pending` to sent.
2. **Language selection:** Apply the selected language to all visible interface text.
3. **QR workflow:** Generate a QR code for each valid booking and enable Staff verification.
4. **Issue workflow:** Retest issue submission between scanning and handover confirmation, then test Staff Issue Handling after an issue is created.

## Test Limitation

Testing was performed manually in the available Docker environment. QR-based pickup could not be tested end to end. Issue submission between scanning and handover confirmation was also unsuccessful, but this result is unrelated to QR generation. The blocked cases must be rerun after the relevant functions are corrected.
