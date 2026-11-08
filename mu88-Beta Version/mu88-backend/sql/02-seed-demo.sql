-- LOCAL DEMO ONLY: exactly 20 records across 12 tables.
-- Password markers are deliberately unusable; initialize them with dev.ps1 -InitializeDemoAccounts.
-- DEMO_ONLY QR values are fixtures, not secure pickup credentials.
-- All inserts commit together; failure is rolled back by the SQL runner.
DECLARE
    existing_rows NUMBER;
    customer_user NUMBER;
    staff_user NUMBER;
    admin_user NUMBER;
    customer_id NUMBER;
    staff_id NUMBER;
    shelf_a NUMBER;
    shelf_b NUMBER;
    future_slot NUMBER;
    past_slot NUMBER;
    scheduled_booking NUMBER;
    completed_booking NUMBER;
    ready_parcel NUMBER;
    released_parcel NUMBER;
    tomorrow_pickup TIMESTAMP := CAST(TRUNC(SYSDATE) + 1 AS TIMESTAMP) + INTERVAL '10' HOUR;
    yesterday_pickup TIMESTAMP := CAST(TRUNC(SYSDATE) - 1 AS TIMESTAMP) + INTERVAL '14' HOUR;
BEGIN
    SELECT SUM(n) INTO existing_rows FROM (
        SELECT COUNT(*) n FROM USERS UNION ALL SELECT COUNT(*) FROM CUSTOMER
        UNION ALL SELECT COUNT(*) FROM STAFF UNION ALL SELECT COUNT(*) FROM ADMIN
        UNION ALL SELECT COUNT(*) FROM SHELF UNION ALL SELECT COUNT(*) FROM SLOT
        UNION ALL SELECT COUNT(*) FROM BOOKING UNION ALL SELECT COUNT(*) FROM CREDENTIAL
        UNION ALL SELECT COUNT(*) FROM PARCEL UNION ALL SELECT COUNT(*) FROM NOTIFICATION
        UNION ALL SELECT COUNT(*) FROM ISSUE UNION ALL SELECT COUNT(*) FROM AUDITLOG
    );
    IF existing_rows <> 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Seed requires empty tables; existing records were not changed.');
    END IF;

    INSERT INTO USERS (email, name, password, phone, language, role)
    VALUES ('student.demo@example.test', 'Demo Student', '!DEMO_LOGIN_DISABLED!', '0000000001', 'en', 'CUSTOMER')
    RETURNING userId INTO customer_user;
    INSERT INTO USERS (email, name, password, phone, language, role)
    VALUES ('staff.demo@example.test', 'Demo Staff', '!DEMO_LOGIN_DISABLED!', '0000000002', 'en', 'STAFF')
    RETURNING userId INTO staff_user;
    INSERT INTO USERS (email, name, password, phone, language, role)
    VALUES ('admin.demo@example.test', 'Demo Admin', '!DEMO_LOGIN_DISABLED!', '0000000003', 'en', 'ADMIN')
    RETURNING userId INTO admin_user;

    INSERT INTO CUSTOMER (studentId, userId) VALUES ('DEMO-S001', customer_user)
    RETURNING customerId INTO customer_id;
    INSERT INTO STAFF (staffNumber, userId) VALUES ('DEMO-ST001', staff_user)
    RETURNING staffId INTO staff_id;
    INSERT INTO ADMIN (userId) VALUES (admin_user);

    INSERT INTO SHELF (location, capacity, currentCount) VALUES ('A-1-01', 20, 1)
    RETURNING shelfId INTO shelf_a;
    INSERT INTO SHELF (location, capacity, currentCount) VALUES ('B-1-01', 20, 0)
    RETURNING shelfId INTO shelf_b;
    INSERT INTO SLOT (slotDate, startTime, endTime, capacity, bookedCount)
    VALUES (TRUNC(SYSDATE) + 1, '10:00', '10:15', 5, 1)
    RETURNING slotId INTO future_slot;
    INSERT INTO SLOT (slotDate, startTime, endTime, capacity, bookedCount)
    VALUES (TRUNC(SYSDATE) - 1, '14:00', '14:15', 5, 1)
    RETURNING slotId INTO past_slot;

    INSERT INTO BOOKING (slotTime, status, createdAt, customerId, slotId)
    VALUES (tomorrow_pickup, 'Scheduled', LOCALTIMESTAMP, customer_id, future_slot)
    RETURNING bookingId INTO scheduled_booking;
    INSERT INTO BOOKING (slotTime, status, createdAt, customerId, slotId)
    VALUES (yesterday_pickup, 'Completed', yesterday_pickup - INTERVAL '1' HOUR, customer_id, past_slot)
    RETURNING bookingId INTO completed_booking;
    INSERT INTO CREDENTIAL (qrCode, issuedAt, expiresAt, isUsed, bookingId)
    VALUES ('DEMO_ONLY_NOT_A_REAL_QR_001', LOCALTIMESTAMP, tomorrow_pickup + INTERVAL '30' MINUTE, 0, scheduled_booking);
    INSERT INTO CREDENTIAL (qrCode, issuedAt, expiresAt, isUsed, bookingId)
    VALUES ('DEMO_ONLY_NOT_A_REAL_QR_002', yesterday_pickup - INTERVAL '1' HOUR,
        yesterday_pickup + INTERVAL '30' MINUTE, 1, completed_booking);

    INSERT INTO PARCEL (trackingNumber, sender, description, status, registeredAt, readyAt,
        customerId, shelfId, bookingId)
    VALUES ('MU88-DEMO-001', 'Demo Book Shop', 'Textbook', 'Ready',
        LOCALTIMESTAMP - INTERVAL '2' HOUR, LOCALTIMESTAMP - INTERVAL '1' HOUR,
        customer_id, shelf_a, scheduled_booking)
    RETURNING parcelId INTO ready_parcel;
    INSERT INTO PARCEL (trackingNumber, sender, description, status, registeredAt, readyAt,
        releasedAt, customerId, shelfId, bookingId)
    VALUES ('MU88-DEMO-002', 'Demo Stationery Shop', 'Stationery with damaged outer box', 'Released',
        yesterday_pickup - INTERVAL '3' HOUR, yesterday_pickup - INTERVAL '2' HOUR,
        yesterday_pickup + INTERVAL '5' MINUTE, customer_id, NULL, completed_booking)
    RETURNING parcelId INTO released_parcel;
    INSERT INTO PARCEL (trackingNumber, sender, description, status, customerId)
    VALUES ('MU88-DEMO-003', 'Demo Clothing Shop', 'Expected clothing parcel', 'Awaiting Arrival', customer_id);

    INSERT INTO NOTIFICATION (type, message, customerId)
    VALUES ('Booking Confirmed', 'DEMO: pickup tomorrow at 10:00-10:15, shelf A-1-01. No email was sent.', customer_id);
    INSERT INTO ISSUE (type, description, status, createdAt, parcelId, staffId)
    VALUES ('Damaged', 'DEMO: customer chose to collect the damaged parcel; investigation remains open.',
        'Open', yesterday_pickup + INTERVAL '4' MINUTE, released_parcel, staff_id);
    INSERT INTO AUDITLOG (action, actor)
    VALUES ('DEMO: seeded local test data; no real parcel handover or notification occurred.', 'demo-seed');
END;
/
COMMIT;
