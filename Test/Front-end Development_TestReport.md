# MU88 Parcel — Frontend Test Report

Scope: Limited to front-end navigation, forms, and interactions. The assessment results incorporate both manual observation and code review; not all items have undergone manual re-verification. Back-end and database functionality are outside the scope of this assessment.

## Customer

| Page | Issue | Function_Idea Reference |
|---|---|---|
| C-01 Login / Register | Registration entry is missing. OTP scope needs confirmation. | FN-007: login/register. OTP is not explicitly required in this feature entry. |
| C-02 Home / C-03 My Parcels | Menu does not open; history, notifications and settings lack normal navigation links. | FN-003: history; FN-005/FN-008: reminders and notifications; FN-016: settings. Menu layout is not prescribed. |
| C-03 My Parcels | Remaining collection time is not displayed. | FN-001: days left. |
| C-06 Book Pickup | Date and time cannot be selected; capacity/load display and existing-booking reschedule/cancel actions are missing. | FN-002: book, reschedule and cancel; FN-006: slot capacity and load levels. |
| C-12 Settings | No way to edit name, email and phone. | FN-016: Client personal details must be editable. |
| C-13 Language Selection | Simplified and Traditional Chinese are not separate; multiple languages can be selected together. | Langaugae entry: English, Simplified Chinese and Traditional Chinese. |

## Staff

| Page | Issue | Function_Idea Reference |
|---|---|---|
| S-02 Staff Dashboard | No links to QR Verification, Settings or Parcel Lookup. | FN-010: QR verification. Staff settings and lookup entry locations need confirmation. |
| S-05 Today's Bookings | Filters and detail expansion do not work; parcel details are missing. | FN-012: pre-pick list. Specific filter/expansion controls come from the user flow. |
| S-07 Overdue Parcels | Follow-up actions after contacting the resident are missing. | No explicit requirement for these actions in Function_Idea; confirm the user-flow scope. |
| S-09 Issue Handling | Investigation notes cannot be entered. | FN-015: issue handling; a separate investigation-notes field is not explicitly specified. |
| S-10 Settings | Previously reported: profile cannot be edited and language cannot be selected. Retest if updated. | Langaugae entry supports language selection; FN-016 is labelled Client, so Staff profile-editing scope needs confirmation. |

## Admin

| Page | Issue | Function_Idea Reference |
|---|---|---|
| A-02 Reports & Logs | No links to Slot Management, Shelf Management or Settings. | FN-011: slot management. Shelf/settings navigation is not explicitly specified. |
| A-03 Audit Log | Displayed filters cannot be used. | These filter fields are not explicitly required; clarify intended UI behaviour. |
| A-04 Daily Summary | Select Date does not provide a date selector. | Date-selector interaction is not explicitly specified; clarify intended UI behaviour. |
| A-05 Performance Metrics | Utilization per time slot is not shown. | FN-013: utilization per slot. |
| A-06 Slot Management | Add, Edit and Delete lack interaction; configuration forms are missing. | FN-011: slot duration, capacity, opening hours, holidays and peak settings. |
| A-07 Shelf Management | Add, Edit and Delete lack interaction; confirm the Add Slot label. | No explicit shelf CRUD or button-label requirement; confirm against the agreed design. |
| A-08 Settings | Language is a text field rather than selectable options. | Langaugae entry: three supported languages; exact control type is not prescribed. |

## Frontend Test Summary

The development index provides direct links to all pages, but it does not replace navigation within each role's interface. Main gaps concern navigation, booking controls, editable settings and management forms.

Prioritize issues supported by Function_Idea. Confirm design-only items before marking them as requirement failures. Static sample values and QR placeholders are not defects at this stage. Retest corrected interactions manually; this report does not establish full-system completion.

## Design Clarification and Follow-up

Some supplied designs do not clearly specify navigation, editable fields and interaction behaviour. These ambiguities may contribute to the gaps identified above; they should be clarified before assigning responsibility.

1. The UI/UX Design team should review and update the relevant diagrams and prototypes against Function_Idea provided by Requirements Engineering.
2. Any unclear or conflicting requirements should be confirmed with Requirements Engineering before the designs are finalized.
3. The updated designs should clearly show navigation, form fields, button actions and expected screen responses, giving frontend developers a shared basis for corrections.
4. Frontend developers should implement the agreed changes. I will then retest the affected pages against the confirmed requirements and updated designs.
