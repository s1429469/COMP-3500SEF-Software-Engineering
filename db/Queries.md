# Common SQL Queries - MU88 Parcel
> For backend reference. Table names match the ER diagram.

## 1. User Related

-- 1.1 Find user by email (for login)
SELECT * FROM USERS WHERE email = :email;

-- 1.2 Get customer info by student ID
SELECT c.customerId, u.email, u.phone, c.studentId
FROM CUSTOMER c
JOIN USERS u ON c.userId = u.userId
WHERE c.studentId = :studentId;

## 2. Parcel Related

-- 2.1 Get all parcels of a customer
SELECT p.parcelId, p.trackingNumber, p.status, p.readyAt, s.location
FROM PARCEL p
JOIN BOOKING b ON p.bookingId = b.bookingId
JOIN CUSTOMER c ON b.customerId = c.customerId
LEFT JOIN SHELF s ON p.shelfId = s.shelfId
WHERE c.customerId = :customerId
ORDER BY p.registeredAt DESC;

-- 2.2 Find parcel by tracking number
SELECT * FROM PARCEL WHERE trackingNumber = :trackingNumber;

-- 2.3 Get overdue parcels (over 72 hours)
SELECT * FROM PARCEL
WHERE status = 'Ready'
AND readyAt < SYSDATE - 3;

-- 2.4 Get all parcels on a shelf
SELECT * FROM PARCEL WHERE shelfId = :shelfId AND status = 'Ready';

## 3. Booking Related

-- 3.1 Get available time slots for a date
SELECT slotId, startTime, endTime, capacity, bookedCount,
       (capacity - bookedCount) AS remaining
FROM SLOT
WHERE TRUNC(slotDate) = :slotDate
ORDER BY startTime;

-- 3.2 Get remaining capacity for a slot
SELECT (capacity - bookedCount) AS remaining
FROM SLOT WHERE slotId = :slotId;

-- 3.3 Get booking history of a customer
SELECT b.bookingId, b.slotTime, b.status, sh.location
FROM BOOKING b
JOIN SLOT sl ON b.slotId = sl.slotId
LEFT JOIN PARCEL p ON b.bookingId = p.bookingId
LEFT JOIN SHELF sh ON p.shelfId = sh.shelfId
WHERE b.customerId = 1
ORDER BY b.createdAt DESC;

-- 3.4 Cancel a booking
UPDATE BOOKING SET status = 'Cancelled' WHERE bookingId = :bookingId;

## 4. QR Code Verification (Front Desk)

-- 4.1 Find booking by QR code
SELECT b.bookingId, b.customerId, b.status, cr.isUsed
FROM CREDENTIAL cr
JOIN BOOKING b ON cr.bookingId = b.bookingId
WHERE cr.qrCode = :qrCode;

-- 4.2 Mark QR code as used
UPDATE CREDENTIAL SET isUsed = 1 WHERE qrCode = :qrCode;

-- 4.3 Mark booking as in progress
UPDATE BOOKING SET status = 'In Progress' WHERE bookingId = :bookingId;

-- 4.4 Mark parcel as collected
UPDATE PARCEL SET status = 'Released', releasedAt = SYSDATE
WHERE parcelId = :parcelId;

## 5. Parcel Registration (Front Desk)

-- 5.1 Register a new parcel
INSERT INTO PARCEL (trackingNumber, sender, description, status, registeredAt)
VALUES (:trackingNumber, :sender, :description, 'Registered', SYSDATE);

-- 5.2 Assign shelf location
UPDATE PARCEL SET shelfId = :shelfId, status = 'Ready', readyAt = SYSDATE
WHERE parcelId = :parcelId;

-- 5.3 Check duplicate tracking number
SELECT COUNT(*) FROM PARCEL WHERE trackingNumber = :trackingNumber;

## 6. Notification and Logs

-- 6.1 Get all notifications for a customer
SELECT * FROM NOTIFICATION WHERE customerId = :customerId ORDER BY sentAt DESC;

-- 6.2 Insert audit log
INSERT INTO AUDITLOG (action, actor, timestamp)
VALUES (:action, :actor, SYSDATE);

## 7. Reports (Admin)

-- 7.1 Total parcels registered on a date
SELECT COUNT(*) FROM PARCEL WHERE TRUNC(registeredAt) = :date;

-- 7.2 Total bookings on a date
SELECT COUNT(*) FROM BOOKING WHERE TRUNC(createdAt) = :date;

-- 7.3 Number of overdue parcels
SELECT COUNT(*) FROM PARCEL WHERE status = 'Ready' AND readyAt < SYSDATE - 3;