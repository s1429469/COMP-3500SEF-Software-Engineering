package com.mu88.backend.business.service;

import static com.mu88.backend.business.repository.BusinessRepository.*;
import com.mu88.backend.business.repository.BusinessRepository;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MaintenanceService {
    private final BusinessRepository db;
    private final MessageService messages;

    public MaintenanceService(BusinessRepository db,MessageService messages) {this.db=db;this.messages=messages;}

    @Transactional
    public void tick() {
        var now=LocalDateTime.now();
        db.update("DELETE FROM BOOKING_HOLD WHERE expiresAt<=?",Timestamp.valueOf(now));
        db.update("DELETE FROM APP_SESSION WHERE expiresAt<=?",Timestamp.valueOf(now));
        db.update("DELETE FROM EMAIL_CODE WHERE expiresAt<=?",Timestamp.valueOf(now));
        for(var booking:db.list("SELECT * FROM BOOKING WHERE status='Scheduled' AND slotTime<?",
                Timestamp.valueOf(now.minusMinutes(30)))) {
            long bookingId=id(booking,"bookingId");
            db.one("SELECT slotId FROM SLOT WHERE slotId=? FOR UPDATE",id(booking,"slotId"));
            if(db.update("UPDATE BOOKING SET status='Expired' WHERE bookingId=? AND status='Scheduled'",bookingId)==1) {
                db.update("UPDATE PARCEL SET bookingId=NULL WHERE bookingId=? AND status='Ready'",bookingId);
                db.update("UPDATE CREDENTIAL SET isUsed=1 WHERE bookingId=?",bookingId);
            }
        }
        for(var parcel:db.list("SELECT * FROM PARCEL WHERE overdue=0 AND readyAt<? AND status<>'Released'",
                Timestamp.valueOf(now.minusHours(72)))) {
            long parcelId=id(parcel,"parcelId");
            if(db.update("UPDATE PARCEL SET overdue=1 WHERE parcelId=? AND overdue=0 AND status<>'Released'",parcelId)==1) {
                messages.notifyCustomer(id(parcel,"customerId"),"Pickup Overdue",text(parcel,"trackingNumber"));
                db.update("INSERT INTO AUDITLOG(action,actor,parcelId) VALUES('Overdue after first Ready +72h','SYSTEM',?)",parcelId);
            }
        }
        for(var booking:db.list("""
                SELECT * FROM BOOKING WHERE status='Scheduled' AND reminderQueued=0 AND slotTime>? AND slotTime<=?
                """,Timestamp.valueOf(now),Timestamp.valueOf(now.plusMinutes(30)))) {
            if(db.update("UPDATE BOOKING SET reminderQueued=1 WHERE bookingId=? AND reminderQueued=0",id(booking,"bookingId"))==1)
                messages.notifyCustomer(id(booking,"customerId"),"Booking Reminder","Booking "+id(booking,"bookingId")+" / "+text(booking,"slotTime"));
        }
    }
}
