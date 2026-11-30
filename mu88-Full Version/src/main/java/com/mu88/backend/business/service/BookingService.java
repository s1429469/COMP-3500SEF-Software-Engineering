package com.mu88.backend.business.service;

import static com.mu88.backend.business.repository.BusinessRepository.*;
import static com.mu88.backend.business.service.BusinessFailure.require;
import com.mu88.backend.business.controller.InputModels.*;
import com.mu88.backend.business.repository.BusinessRepository;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {
    private final BusinessRepository db;
    private final ParcelService parcels;
    private final MessageService messages;

    public BookingService(BusinessRepository db,ParcelService parcels,MessageService messages) {
        this.db=db; this.parcels=parcels; this.messages=messages;
    }

    public List<Map<String,Object>> slots(java.time.LocalDate date,int days) {
        require(days>=1 && days<=7,"Days must be 1 to 7");
        return db.list("""
                SELECT s.*,GREATEST(0,s.capacity-s.bookedCount-
                (SELECT COUNT(*) FROM BOOKING_HOLD h WHERE h.slotId=s.slotId AND h.expiresAt>CURRENT_TIMESTAMP)) AS remaining
                FROM SLOT s WHERE s.slotDate>=? AND s.slotDate<? ORDER BY s.slotDate,s.startTime
                """,java.sql.Date.valueOf(date),java.sql.Date.valueOf(date.plusDays(days)));
    }

    @Transactional
    public Map<String,Object> hold(LoginIdentity who,Hold input) {
        who.roles("CUSTOMER");
        require(input.parcelIds().stream().distinct().count()==input.parcelIds().size(),"Duplicate parcel");
        var slot=db.one("SELECT * FROM SLOT WHERE slotId=? FOR UPDATE",input.slotId());
        require(slotStart(slot).isAfter(LocalDateTime.now()) && id(slot,"available")==1,"Slot unavailable or already started");
        long holds=db.count("SELECT COUNT(*) FROM BOOKING_HOLD WHERE slotId=? AND expiresAt>CURRENT_TIMESTAMP",input.slotId());
        require(id(slot,"bookedCount")+holds<id(slot,"capacity"),"Slot full");
        String hold=PasswordCodec.randomToken();
        db.update("INSERT INTO BOOKING_HOLD(holdId,customerId,slotId,expiresAt) VALUES(?,?,?,?)",
                hold,who.customerId(),input.slotId(),Timestamp.valueOf(LocalDateTime.now().plusMinutes(5)));
        for (long parcelId:input.parcelIds().stream().sorted().toList()) {
            var parcel=parcels.accessible(who,parcelId,true);
            checkBookable(parcel);
            require(!parcels.reserved(parcelId),"Parcel temporarily reserved");
            db.update("INSERT INTO HOLD_PARCEL(holdId,parcelId) VALUES(?,?)",hold,parcelId);
        }
        return Map.of("holdId",hold,"expiresInSeconds",300);
    }

    private void checkBookable(Map<String,Object> parcel) {
        require("Ready".equals(text(parcel,"status")) && id(parcel,"bookingId")==0,"Parcel is not available for booking");
        require(db.count("SELECT COUNT(*) FROM SHELF WHERE shelfId=? AND available=1 AND retired=0",id(parcel,"shelfId"))==1,"Shelf unavailable");
        require(db.count("SELECT COUNT(*) FROM ISSUE WHERE parcelId=? AND status<>'Closed'",id(parcel,"parcelId"))==0,"Parcel has an open issue");
    }

    @Transactional
    public Map<String,Object> confirm(LoginIdentity who,String holdId) {
        who.roles("CUSTOMER");
        var first=db.one("SELECT * FROM BOOKING_HOLD WHERE holdId=? AND customerId=?",holdId,who.customerId());
        var slot=db.one("SELECT * FROM SLOT WHERE slotId=? FOR UPDATE",id(first,"slotId"));
        var hold=db.one("SELECT * FROM BOOKING_HOLD WHERE holdId=? AND customerId=? FOR UPDATE",holdId,who.customerId());
        require(AccountService.time(hold,"expiresAt").isAfter(LocalDateTime.now()),"Hold expired");
        require(slotStart(slot).isAfter(LocalDateTime.now()) && id(slot,"available")==1,"Slot unavailable");
        // Holds count against capacity. A later capacity reduction cannot invalidate existing bookings.
        require(id(slot,"bookedCount")<id(slot,"capacity"),"Slot capacity reduced; choose another slot");
        var linked=db.list("SELECT parcelId FROM HOLD_PARCEL WHERE holdId=? ORDER BY parcelId",holdId);
        require(!linked.isEmpty(),"No parcels selected");
        long booking=db.insert("""
                INSERT INTO BOOKING(slotTime,status,customerId,slotId) VALUES(?,'Scheduled',?,?)
                ""","BOOKINGID",Timestamp.valueOf(slotStart(slot)),who.customerId(),id(slot,"slotId"));
        for (var link:linked) {
            long parcelId=id(link,"parcelId");
            var parcel=parcels.accessible(who,parcelId,true);
            checkBookable(parcel);
            db.update("UPDATE PARCEL SET bookingId=? WHERE parcelId=?",booking,parcelId);
            db.update("INSERT INTO BOOKING_PARCEL(bookingId,parcelId) VALUES(?,?)",booking,parcelId);
            parcels.event(who,parcelId,"Ready","Ready","Booking confirmed");
        }
        db.update("UPDATE SLOT SET bookedCount=bookedCount+1 WHERE slotId=?",id(slot,"slotId"));
        db.update("DELETE FROM BOOKING_HOLD WHERE holdId=?",holdId);
        messages.notifyCustomer(who.customerId(),"Booking Confirmed","Booking "+booking+" / "+slotStart(slot));
        return detail(who,booking);
    }

    @Transactional
    public void releaseHold(LoginIdentity who,String holdId) {
        who.roles("CUSTOMER");
        db.update("DELETE FROM BOOKING_HOLD WHERE holdId=? AND customerId=?",holdId,who.customerId());
    }

    public List<Map<String,Object>> list(LoginIdentity who,java.time.LocalDate date,String status) {
        var args=new java.util.ArrayList<Object>();
        String sql="""
                SELECT b.*,u.name AS customerName,s.startTime,s.endTime,
                (SELECT COUNT(*) FROM BOOKING_PARCEL bp WHERE bp.bookingId=b.bookingId) AS parcelCount
                FROM BOOKING b JOIN SLOT s ON s.slotId=b.slotId
                JOIN CUSTOMER c ON c.customerId=b.customerId JOIN USERS u ON u.userId=c.userId WHERE 1=1
                """;
        if ("CUSTOMER".equals(who.role())) { sql+=" AND b.customerId=?"; args.add(who.customerId()); }
        else who.roles("STAFF","ADMIN");
        if (date!=null) {sql+=" AND s.slotDate=?";args.add(java.sql.Date.valueOf(date));}
        if (status!=null && !status.isBlank()) {sql+=" AND b.status=?";args.add("No-Show".equals(status)?"Expired":status);}
        return db.list(sql+" ORDER BY b.slotTime DESC",args.toArray());
    }

    public Map<String,Object> detail(LoginIdentity who,long bookingId) {
        var booking=accessible(who,bookingId,false);
        var result=new java.util.LinkedHashMap<>(booking);
        result.put("parcels",db.list("""
                SELECT p.*,s.location FROM BOOKING_PARCEL bp JOIN PARCEL p ON p.parcelId=bp.parcelId
                LEFT JOIN SHELF s ON s.shelfId=p.shelfId WHERE bp.bookingId=? ORDER BY p.parcelId
                """,bookingId));
        result.put("customer",db.one("SELECT u.name,u.email FROM CUSTOMER c JOIN USERS u ON u.userId=c.userId WHERE c.customerId=?",id(booking,"customerId")));
        return result;
    }

    public List<Map<String,Object>> groups(LoginIdentity who,java.time.LocalDate date,String status) {
        who.roles("STAFF");
        var groups=new java.util.LinkedHashMap<Long,Map<String,Object>>();
        for(var row:list(who,date,status)) {
            long slotId=id(row,"slotId");
            var group=groups.computeIfAbsent(slotId,key->{
                var data=new java.util.LinkedHashMap<String,Object>();
                data.put("slotId",slotId);data.put("startTime",text(row,"startTime"));data.put("endTime",text(row,"endTime"));
                data.put("bookings",0L);data.put("parcelCount",0L);data.put("noShows",0L);
                data.put("customers",new java.util.ArrayList<String>());
                data.put("bookingIds",new java.util.ArrayList<Long>());
                return data;
            });
            group.put("bookings",(Long)group.get("bookings")+1);
            group.put("parcelCount",(Long)group.get("parcelCount")+id(row,"parcelCount"));
            if("Expired".equals(text(row,"status"))) group.put("noShows",(Long)group.get("noShows")+1);
            String initials=java.util.Arrays.stream(text(row,"customerName").split("\\s+"))
                    .filter(part->!part.isEmpty()).map(part->part.substring(0,1)+".")
                    .collect(java.util.stream.Collectors.joining());
            @SuppressWarnings("unchecked") var customers=(java.util.List<String>)group.get("customers");
            @SuppressWarnings("unchecked") var bookingIds=(java.util.List<Long>)group.get("bookingIds");
            customers.add(initials);bookingIds.add(id(row,"bookingId"));
        }
        return List.copyOf(groups.values());
    }

    public Map<String,Object> accessible(LoginIdentity who,long bookingId,boolean lock) {
        var booking=db.one("SELECT * FROM BOOKING WHERE bookingId=?"+(lock?" FOR UPDATE":""),bookingId);
        if ("CUSTOMER".equals(who.role())) {
            if (id(booking,"customerId")!=who.customerId()) throw new BusinessFailure(404,"Booking not found");
        } else who.roles("STAFF","ADMIN");
        return booking;
    }

    @Transactional
    public void cancel(LoginIdentity who,long bookingId) {
        var booking=accessible(who,bookingId,true);
        require("Scheduled".equals(text(booking,"status")) && AccountService.time(booking,"slotTime").plusMinutes(30).isAfter(LocalDateTime.now()),"Booking cannot be cancelled");
        db.one("SELECT slotId FROM SLOT WHERE slotId=? FOR UPDATE",id(booking,"slotId"));
        db.update("UPDATE BOOKING SET status='Cancelled' WHERE bookingId=?",bookingId);
        for(var parcel:db.list("SELECT parcelId,status FROM PARCEL WHERE bookingId=?",bookingId))
            parcels.event(who,id(parcel,"parcelId"),text(parcel,"status"),text(parcel,"status"),"Booking cancelled");
        db.update("UPDATE PARCEL SET bookingId=NULL WHERE bookingId=?",bookingId);
        db.update("UPDATE CREDENTIAL SET isUsed=1 WHERE bookingId=?",bookingId);
        db.update("UPDATE SLOT SET bookedCount=GREATEST(0,bookedCount-1) WHERE slotId=?",id(booking,"slotId"));
        messages.notifyCustomer(id(booking,"customerId"),"Booking Cancelled","Booking "+bookingId);
    }

    @Transactional
    public Map<String,Object> reschedule(LoginIdentity who,long bookingId,long slotId) {
        who.roles("CUSTOMER");
        var booking=accessible(who,bookingId,true);
        require("Scheduled".equals(text(booking,"status")) && AccountService.time(booking,"slotTime").plusMinutes(30).isAfter(LocalDateTime.now()),"Booking cannot be rescheduled");
        require(id(booking,"slotId")!=slotId,"Choose a different slot");
        // Always lock both slots by ID to avoid opposite-direction rescheduling deadlocks.
        for(long id:java.util.stream.LongStream.of(id(booking,"slotId"),slotId).sorted().toArray())
            db.one("SELECT slotId FROM SLOT WHERE slotId=? FOR UPDATE",id);
        var slot=db.one("SELECT * FROM SLOT WHERE slotId=?",slotId);
        long held=db.count("SELECT COUNT(*) FROM BOOKING_HOLD WHERE slotId=? AND expiresAt>CURRENT_TIMESTAMP",slotId);
        require(id(slot,"available")==1 && slotStart(slot).isAfter(LocalDateTime.now()) && id(slot,"bookedCount")+held<id(slot,"capacity"),"Slot unavailable");
        for(var parcel:db.list("SELECT * FROM PARCEL WHERE bookingId=? ORDER BY parcelId FOR UPDATE",bookingId)) {
            require("Ready".equals(text(parcel,"status")),"Parcel is no longer Ready");
            require(db.count("SELECT COUNT(*) FROM SHELF WHERE shelfId=? AND available=1 AND retired=0",id(parcel,"shelfId"))==1,"Shelf unavailable");
            require(db.count("SELECT COUNT(*) FROM ISSUE WHERE parcelId=? AND status<>'Closed'",id(parcel,"parcelId"))==0,"Open issue");
        }
        db.update("UPDATE SLOT SET bookedCount=GREATEST(0,bookedCount-1) WHERE slotId=?",id(booking,"slotId"));
        db.update("UPDATE SLOT SET bookedCount=bookedCount+1 WHERE slotId=?",slotId);
        db.update("UPDATE BOOKING SET slotId=?,slotTime=?,reminderQueued=0 WHERE bookingId=?",slotId,Timestamp.valueOf(slotStart(slot)),bookingId);
        for(var parcel:db.list("SELECT parcelId,status FROM PARCEL WHERE bookingId=?",bookingId))
            parcels.event(who,id(parcel,"parcelId"),text(parcel,"status"),text(parcel,"status"),"Booking rescheduled");
        messages.notifyCustomer(who.customerId(),"Booking Confirmed","Rescheduled booking "+bookingId+" / "+slotStart(slot));
        return detail(who,bookingId);
    }

    @Transactional
    public Map<String,Object> start(LoginIdentity who,long bookingId,String email) {
        who.roles("STAFF");
        var booking=accessible(who,bookingId,true);
        require("Scheduled".equals(text(booking,"status")),"Booking not Scheduled");
        var now=LocalDateTime.now();
        var start=AccountService.time(booking,"slotTime");
        require(!now.isBefore(start) && now.isBefore(start.plusMinutes(30)),"Outside pickup window");
        require(db.count("""
                SELECT COUNT(*) FROM CUSTOMER c JOIN USERS u ON u.userId=c.userId
                WHERE c.customerId=? AND LOWER(u.email)=?
                """,id(booking,"customerId"),email.trim().toLowerCase(java.util.Locale.ROOT))==1,"Customer email does not match");
        var linked=db.list("SELECT * FROM PARCEL WHERE bookingId=? ORDER BY parcelId FOR UPDATE",bookingId);
        require(!linked.isEmpty(),"Booking has no reserved parcels");
        for(var parcel:linked) {
            require("Ready".equals(text(parcel,"status")),"Parcel no longer Ready");
            require(db.count("SELECT COUNT(*) FROM ISSUE WHERE parcelId=? AND status<>'Closed'",id(parcel,"parcelId"))==0,"Open issue");
            db.update("UPDATE PARCEL SET status='Being Released' WHERE parcelId=?",id(parcel,"parcelId"));
            parcels.event(who,id(parcel,"parcelId"),"Ready","Being Released","Manual pickup started");
        }
        db.update("UPDATE BOOKING SET status='In Progress',startedAt=CURRENT_TIMESTAMP WHERE bookingId=?",bookingId);
        return detail(who,bookingId);
    }

    @Transactional
    public void handover(LoginIdentity who,long bookingId,String trackingNumber) {
        who.roles("CUSTOMER","STAFF");
        var booking=accessible(who,bookingId,true);
        require("In Progress".equals(text(booking,"status")),"Pickup has not started");
        var parcel=db.one("SELECT * FROM PARCEL WHERE bookingId=? AND trackingNumber=? FOR UPDATE",bookingId,trackingNumber.trim());
        require("Being Released".equals(text(parcel,"status")),"Parcel cannot be released");
        require(db.count("SELECT COUNT(*) FROM ISSUE WHERE parcelId=? AND status<>'Closed'",id(parcel,"parcelId"))==0,"Parcel has an open issue");
        release(who,parcel);
        completeIfFinished(bookingId);
    }

    public void release(LoginIdentity who,Map<String,Object> parcel) {
        parcels.freeShelf(id(parcel,"shelfId"));
        db.update("UPDATE PARCEL SET status='Released',releasedAt=CURRENT_TIMESTAMP,shelfId=NULL WHERE parcelId=?",id(parcel,"parcelId"));
        parcels.event(who,id(parcel,"parcelId"),text(parcel,"status"),"Released","Manual handover confirmed");
    }

    public void completeIfFinished(long bookingId) {
        long pending=db.count("""
                SELECT COUNT(*) FROM BOOKING_PARCEL bp JOIN PARCEL p ON p.parcelId=bp.parcelId
                WHERE bp.bookingId=? AND p.bookingId=bp.bookingId AND p.status<>'Released'
                AND NOT EXISTS(SELECT 1 FROM ISSUE i WHERE i.parcelId=p.parcelId AND i.bookingId=? AND i.status<>'Closed')
                """,bookingId,bookingId);
        if(pending==0) {
            db.update("UPDATE BOOKING SET status='Completed',completedAt=CURRENT_TIMESTAMP WHERE bookingId=? AND status='In Progress'",bookingId);
            db.update("UPDATE CREDENTIAL SET isUsed=1 WHERE bookingId=?",bookingId);
        }
        // bookedCount is intentionally not decreased on completion or no-show.
    }

    public static LocalDateTime slotStart(Map<String,Object> slot) {
        Object date=value(slot,"slotDate");
        java.time.LocalDate local;
        if(date instanceof java.sql.Date d) local=d.toLocalDate();
        else if(date instanceof Timestamp t) local=t.toLocalDateTime().toLocalDate();
        else if(date instanceof java.time.LocalDate d) local=d;
        else throw new IllegalStateException("Unsupported slot date");
        return local.atTime(java.time.LocalTime.parse(text(slot,"startTime")));
    }
}
