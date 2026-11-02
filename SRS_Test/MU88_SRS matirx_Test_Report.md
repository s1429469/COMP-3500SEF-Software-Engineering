# MU88 Parcel SRS matrix Test Findings

**Prepared on 1 November 2026**

This report combines my earlier findings with the current website review. It covers pages, input controls, feedback and navigation that can be implemented without backend integration.

**References:** SRS matirx.md (requirements traceability matrix), Function_Idea.xlsx and the original screenshot-based test notes.  
**Website:** https://testingparcel.pages.dev/login

| ID | Page | Issue | Reference |
| :--- | :--- | :--- | :--- |
| FE-01 | C-03 My Parcels | Missing tracking number search | SRS FR-06 |
| FE-02 | C-06 Book Pickup | Missing slot load labels | Function_Idea FN-006 |
| FE-03 | C-11 Feedback / Issue Report | Missing submission feedback | FN-015: feedback feature; result feedback is an interaction improvement |
| FE-04 | C-12 Settings | Missing profile editing | Function_Idea FN-016 (Client) |
| FE-05 | S-06 QR Verification | Missing per-parcel handover input | SRS FR-19 |
| FE-06 | S-07 Overdue Parcels | Contact does not open a window | SRS FR-18 |
| FE-07 | C-04 Parcel Detail / S-07 Overdue Parcels | Inconsistent shelf code format | SRS matrix section 2.3 and FR-16A |

---

## Corrections and Retesting

UI/UX Design should clarify interactions against Function_Idea and the agreed SRS. Unclear rules should be confirmed with Requirements Engineering before frontend changes. I will retest against the confirmed design and record the results.

The earlier wide-layout and duplicate-slot observations are not confirmed failures. Layout findings need viewport dimensions and evidence of clipping or overflow. A duplicate-slot warning requires checking whether that date already contains the same slot.

---

## Issue Details

### FE-01 Missing Tracking Number Search
**C-03 My Parcels | SRS FR-06**

* **Steps:** Open My Parcels.
* **Observation:** The page displays a parcel list but has no search field or search button.
* **Recommendation:** Add a tracking number input and search action. Sample data may be used to demonstrate results; real queries are outside this phase.
![C-03 My Parcels](01-parcels.png)

---

### FE-02 Missing Slot Load Labels
**C-06 Book Pickup | Function_Idea FN-006**

* **Steps:** Open Book Pickup and select Choose time slot.
* **Observation:** Slots display remaining capacity or Unavailable, but do not show Quiet, Moderate, Busy or Full load levels.
* **Recommendation:** Add load labels and their visual states. Use sample states to verify the display.
![C-06 Book Pickup](04-slots.png)
---

### FE-03 Missing Submission Feedback
**C-11 Feedback / Issue Report | Function_Idea FN-015 (feedback feature); result feedback is an interaction improvement.**

* **Steps:** Select an issue type, enter a description and submit the report.
* **Observation:** My earlier test returned directly to Parcel Detail without clear submission feedback. Submission was not repeated in this review; retesting on the current version is needed.
* **Recommendation:** Show a clear operation result. Before backend integration, label simulated submission accurately rather than claiming successful storage. Returning to Parcel Detail is not itself an error.
![C-11 Feedback](02-detail.png)
---

### FE-04 Missing Profile Editing
**C-12 Settings | Function_Idea FN-016 (Client)**

* **Steps:** Open Customer Settings.
* **Observation:** The page shows student ID, email and actions such as Change Password, but has no name, phone or profile-editing action.
* **Recommendation:** Provide a form or dialog for editing name, email and phone. Check input and feedback only; actual saving is excluded. Duplicate language controls are a layout suggestion only.
![C-12 Settings](03-settings.png)
---

### FE-05 Missing Per-Parcel Handover Input
**S-06 QR Verification | SRS FR-19**

* **Steps:** Open QR Verification.
* **Observation:** The page has a scan placeholder, verification result and Confirm Handover, but no per-parcel tracking number input or individual processing results.
* **Recommendation:** Add manual tracking number entry, result messages and completion states for each parcel. Real scanning and verification require later integration testing.
![S-06 QR Verification](06-qr-verification.png)
---

### FE-06 Contact Does Not Open a Window
**S-07 Overdue Parcels | SRS FR-18**

* **Steps:** Click Contact for the first overdue parcel.
* **Observation:** The page does not change. No contact dialog, message input, contact count or history area appears.
* **Recommendation:** Add the contact window and input controls. Use sample records for counts and history; real sending and record saving are excluded.
![S-07 Overdue Parcels](05-overdue.png)
---

### FE-07 Inconsistent Shelf Code Format
**C-04 Parcel Detail / S-07 Overdue Parcels | SRS matrix section 2.3 and FR-16A**

* **Steps:** Compare Parcel Detail and Overdue Parcels with the updated shelf format.
* **Observation:** Parcel Detail shows A05 and Overdue Parcels uses older codes such as A-3-12. The updated design specifies codes such as A-01.
* **Recommendation:** Standardize frontend examples and displayed codes to a letter, hyphen and two digits, such as A-01. Real location matching is outside this test.
![C-04 Parcel Detail](08-detail.png)
* **Note:** See the FE-06 screenshot for older overdue-page codes such as A-3-12.