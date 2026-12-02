# MU88 Parcel Deployed Web System Test Report

**Test date:** 2 December 2026  
**Tester:** Testing role member  
**Target:** `https://nirvana-looksmart-walnut-cross.trycloudflare.com`  
**Test type:** Manual deployed-web system and integration test

## 1. Purpose

This is the primary system test. It verifies the deployed frontend, backend and database together through the working web application. Results include direct browser observations and the tester's completed real-device barcode scan. The separate local report supplies API and Oracle evidence only.

## 2. Functional Test Results

| ID | Function | Test and observed result | Status |
|---|---|---|---|
| OR-01 | Customer login | The Customer demo account logged in and reached C-02 Customer Dashboard with live account data. | Pass |
| OR-02 | Language selection | English, Simplified Chinese and Traditional Chinese could be selected on the login page, and the visible login content changed to the selected language. | Pass |
| OR-03 | Customer navigation and logout | Menu, My Parcels, Register Tracking, Notifications, Book Pickup, Manage Booking, QR, History and Settings were reachable. Customer Logout ended the session and returned to Login. | Pass |
| OR-04 | Administrator login/navigation | Admin login reached A-02; Slot, Shelf, Settings, Audit, Daily Summary and Performance Metrics links were present. | Pass |
| OR-05 | Slot creation | Admin created `2026-12-03 09:00–09:15` and `09:15–09:30`, capacity 5. Customer saw the same available capacity. | Pass |
| OR-06 | Slot selection | Admin could select an available future time, and the system created the corresponding 15-minute slot for Customer booking. | Pass |
| OR-07 | Booking | Customer selected Ready parcel `MU88-DEMO-001`, held a slot and confirmed booking 161. The dashboard and Manage Booking showed the correct date and time. | Pass |
| OR-08 | Booking confirmation | The booking was created successfully and the scheduled parcel, date and time were shown in Manage Booking. | Pass |
| OR-09 | QR generation | C-08 generated a real QR and displayed booking 161 with the correct pickup time. | Pass |
| OR-10 | Rescheduling | Booking 161 changed from `09:00–09:15` to `09:15–09:30`; the updated time appeared in Manage Booking. | Pass |
| OR-11 | Cancellation | Booking 161 was cancelled and no active booking remained. | Pass |
| OR-12 | QR invalidation | After cancellation, C-08 displayed “No QR code available” and disabled the QR button. The earlier cancellation QR defect is resolved online. | Pass |
| OR-13 | Staff login/navigation | Staff login reached S-02. Intake, Today's Bookings, QR Verification, Parcel Lookup, Overdue Parcels and Issue Handling were available. | Pass |
| OR-14 | Staff Settings | Staff could enter Settings from the Staff interface and use the available settings functions successfully. | Pass |
| OR-15 | Registered parcel intake | Staff accepted customer-registered `MU88-DEMO-003`, assigned C-01 and received a successful registration message. | Pass |
| OR-16 | Staff-first unmatched intake | Staff entered `TEST-ONLINE-20261202-2`, assigned D-01 and stored it as an unmatched Ready parcel. | Pass |
| OR-17 | Later customer matching | Customer registered the same tracking number; parcel 161 was linked without duplication and retained Ready status and shelf D-01. | Pass |
| OR-18 | Parcel lookup | Staff Parcel Lookup displayed live matched and unmatched parcels, status, shelf and customer details. | Pass |
| OR-19 | Issue report | During integration testing, an issue was submitted after pickup started and before handover. Issue 2 was stored and returned with status Open, satisfying the agreed acceptance check that a submitted report exists. | Pass |
| OR-20 | Audit trail | A-03 recorded booking confirmation, rescheduling, cancellation, intake, shelf assignment and later customer matching with actor, parcel, before/after status and shelf. | Pass |
| OR-21 | Camera barcode scan and intake | A real-device camera scan populated the parcel barcode and the Staff intake process completed successfully. | Pass |
| OR-22 | Email delivery | The deployed project did not send real email notifications. In-app notifications do not count as email delivery. | Not Implemented |

## 3. Non-Functional Test Results

| ID | Area | Observation | Status |
|---|---|---|---|
| ONF-01 | Deployment reproducibility | The hosted deployment supplied the integration assets missing from the downloaded snapshot; live role-based pages and API data loaded successfully. | Pass |
| ONF-02 | Access control | Customer, Staff and Administrator accounts were routed to their respective interfaces. | Pass |
| ONF-03 | Data consistency | Booking, rescheduling, cancellation, shelf assignment and customer matching remained consistent across Customer, Staff and Admin views and audit records. | Pass |
| ONF-04 | Localization | The login page switched correctly among English, Simplified Chinese and Traditional Chinese during the corrected-version retest. | Pass |
| ONF-05 | Loading and feedback | Several pages briefly displayed prototype values before live data replaced them. No final booking-data mismatch was retained after loading in the corrected test. | Partial Pass |
| ONF-06 | Responsive layout | Customer pages were usable in the narrow in-app browser and Staff/Admin pages rendered without observed overlap at the tested size. The full SRS browser and viewport matrix was not executed. | Partial Pass |
| ONF-07 | Traceability | A-03 provided chronological records for all mutations made during this retest. | Pass |

## 4. Corrected Integration Regressions

These functions existed in the earlier frontend, were temporarily lost or ineffective after integration, and passed after correction.

| ID | Corrected function | Retest result | Status |
|---|---|---|---|
| O-D01 | Login-page language switch | All three languages changed the visible login content. | Resolved — Pass |
| O-D02 | Customer Logout | Logout ended the Customer session and returned to Login. | Resolved — Pass |
| O-D03 | Staff Settings | Staff could open and use Settings. | Resolved — Pass |

One presentation improvement remains: live pages should hide prototype placeholders and show a loading state until API data is ready.

## 5. Retest Conclusion

The hosted version resolves the main browser-integration gap from the downloaded repository. Customer, Staff and Admin login, live data loading, booking, QR generation, rescheduling, cancellation, parcel intake, unmatched parcel matching and audit logging worked together. The previous “QR remains available after cancellation” issue is fixed online, and Admin time selection is constrained to 15-minute intervals in the UI.

The corrected version passed login-page language switching, Customer Logout and Staff Settings. Barcode scanning, parcel intake and issue-report persistence also passed. Real email delivery is not implemented. Accessibility, Safari compatibility, backup recovery and controlled 72-hour overdue testing remain outside this retest.

## 6. Test Data and Cleanup

- Booking 161 was created, rescheduled and then cancelled.
- The two temporary 3 December slots were disabled after testing.
- `MU88-DEMO-003` was received and placed on C-01.
- Test parcel `TEST-ONLINE-20261202-2` remains as parcel 161 on D-01 and is linked to Demo Student so the audit evidence remains traceable.
