# MU88 Parcel — Login and Parcel Query Test Cases

## Scope and Status

I prepared these test cases for login and customer parcel queries. End-to-end execution is pending because the frontend, backend and database are not connected. No execution results or pass/fail outcomes are claimed.

References: Function_Idea.xlsx — FN-007 (login/register) and FN-001 (My Packages).

## Preconditions

After integration, prepare two test customer accounts, A and B, with separate parcels. Account A should have one registered parcel without a booking and one with a booking. Also prepare an account with no parcels. Use test data only.

## Login

| ID | Test Scenario / Preconditions | Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| LOGIN-01 | Existing account with valid credentials | Open Login; enter the account email and correct password; select Login. | Login succeeds and the customer Home page opens. | Not executed. | Not Run — awaiting integration |
| LOGIN-02 | Existing account, incorrect password | Enter the account email and an incorrect password; select Login. | Login is rejected with a clear message; the user remains logged out. | Not executed. | Not Run — awaiting integration |
| LOGIN-03 | Unregistered email | Enter an unregistered email and a password; select Login. | Login is rejected; no customer session is created. | Not executed. | Not Run — awaiting integration |
| LOGIN-04 | Empty email | Leave email blank; enter a password; select Login. | A required-field message is shown and login does not proceed. | Not executed. | Not Run — awaiting integration |
| LOGIN-05 | Empty password | Enter an email; leave password blank; select Login. | A required-field message is shown and login does not proceed. | Not executed. | Not Run — awaiting integration |
| LOGIN-06 | Invalid email format | Enter an invalid email such as abc and a password; select Login. | A clear validation message is shown; login does not succeed. | Not executed. | Not Run — awaiting integration |

## Parcel Query

Query here means viewing My Parcels and Parcel Detail, not assuming a separate search box exists.

| ID | Test Scenario / Preconditions | Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| PARCEL-01 | A has a registered parcel without a booking | Log in as A; open My Parcels. | The registered parcel is displayed even though no pickup slot has been booked. | Not executed. | Not Run — awaiting integration |
| PARCEL-02 | A has a parcel with a booking | Log in as A; open My Parcels. | The booked parcel appears with the status matching its test record. | Not executed. | Not Run — awaiting integration |
| PARCEL-03 | Customer has no parcels | Log in using the empty account; open My Parcels. | A clear empty-state message is shown, without unrelated sample parcels. | Not executed. | Not Run — awaiting integration |
| PARCEL-04 | A and B have separate parcels | Log in as A and inspect My Parcels; log out; log in as B and repeat. | Each customer sees only their own parcels. | Not executed. | Not Run — awaiting integration |
| PARCEL-05 | A has a parcel with known details | Log in as A; open that parcel from My Parcels. | The details correspond to the selected parcel, not a fixed example. | Not executed. | Not Run — awaiting integration |
| PARCEL-06 | A has a Ready parcel with an assigned shelf and known collection deadline | Log in as A; view the parcel list and details. | Ready status, shelf location and remaining collection time agree with the test record and confirmed 72-hour rule. | Not executed. | Not Run — awaiting integration |
| PARCEL-07 | A registered a tracking number before Staff check-in | Staff scans/checks in the same tracking number and assigns a shelf; A refreshes My Parcels. | The existing registered parcel is matched and its displayed information updates; no duplicate parcel appears. | Not executed. | Not Run — awaiting integration |

## Execution Notes

These expected results are planned acceptance checks, not observed outcomes. Confirm validation messages and the starting point of the 72-hour period with Requirements Engineering before execution. After integration, I will record actual results, Pass/Fail status, execution date and supporting screenshots for each case, then report and retest any defects.
