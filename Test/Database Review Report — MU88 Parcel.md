# Database Review Report — MU88 Parcel

I reviewed `MU88_create_tables.sql` against the requirements. These findings are from code review; database execution testing has not been performed.

| ID | Finding | Impact | Suggested Fix | Requirement Reference |
|---|---|---|---|---|
| DB-01 | `USERS` has no name field. | User names cannot be stored or updated. | Add a name field. | `Function_Idea.xlsx`: FN-016 |
| DB-02 | `PARCEL` links to a customer only through `BOOKING`. | Before booking, a registered parcel has no stored link to its customer. | Add `PARCEL.customerId` referencing `CUSTOMER.customerId`; save the logged-in customer's ID during registration. | `Function_Idea.xlsx`: FN-001; `class-diagram.md`: Customer owns Parcel |

**Status:** Both findings await correction and execution testing.
DB-01 (Missing Name Field): I have added a name field to the USERS table using an ALTER TABLE statement. This will support the "Update Name" feature.
DB-02 (Parcel-Customer Link): I have added a customerId foreign key directly to the PARCEL table, referencing CUSTOMER(customerId). During the registration (inbound) process, the system will now directly link the parcel to the customer, eliminating the dependency on a pre-existing booking.