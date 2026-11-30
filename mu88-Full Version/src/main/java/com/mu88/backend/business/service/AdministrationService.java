package com.mu88.backend.business.service;

import static com.mu88.backend.business.repository.BusinessRepository.*;
import static com.mu88.backend.business.service.BusinessFailure.require;
import com.mu88.backend.business.controller.InputModels.*;
import com.mu88.backend.business.repository.BusinessRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdministrationService {
    private final BusinessRepository db;

    public AdministrationService(BusinessRepository db) { this.db=db; }

    public List<Map<String,Object>> shelves(LoginIdentity who) {
        who.roles("STAFF","ADMIN","CUSTOMER");
        var rows=db.list("SELECT * FROM SHELF ORDER BY location");
        for(var row:rows) row.put("gridCode",gridCode(text(row,"location")));
        return rows;
    }

    // The original picker uses A-01. Preserve the physical shelf ID and stored
    // location; first-level legacy shelves A-1-01 share that display coordinate.
    public static String gridCode(String location) {
        if(location.matches("^[A-Z]-0[1-9]$")) return location;
        if(location.matches("^[A-Z]-1-0[1-9]$")) return location.replace("-1-","-");
        return null;
    }

    @Transactional
    public List<Map<String,Object>> layout(LoginIdentity who,ShelfLayout input) {
        who.roles("ADMIN");
        require(input.cols()>=1 && input.cols()<=26 && input.rows()>=1 && input.rows()<=9,"Invalid shelf dimensions");
        // Serialize generation without changing existing inventory or availability.
        db.list("SELECT userId FROM USERS WHERE role='ADMIN' ORDER BY userId FOR UPDATE");
        for(int col=0;col<input.cols();col++) {
            for(int row=1;row<=input.rows();row++) {
                String location=String.valueOf((char)('A'+col))+"-"+String.format(java.util.Locale.ROOT,"%02d",row);
                String legacy=location.replace("-","-1-");
                if(db.count("SELECT COUNT(*) FROM SHELF WHERE location=? OR location=?",location,legacy)==0)
                    db.insert("INSERT INTO SHELF(location,capacity,available) VALUES(?,1,1)","SHELFID",location);
            }
        }
        audit(who,"Shelf layout generated; existing shelves preserved");
        return shelves(who);
    }

    @Transactional
    public Map<String,Object> shelf(LoginIdentity who,Long shelfId,Shelf input) {
        who.roles("ADMIN");
        if(shelfId==null) {
            shelfId=db.insert("INSERT INTO SHELF(location,capacity,available) VALUES(?,?,?)","SHELFID",input.location().trim(),input.capacity(),input.available()?1:0);
        } else {
            var row=db.one("SELECT * FROM SHELF WHERE shelfId=? FOR UPDATE",shelfId);
            require(id(row,"retired")==0,"Shelf retired");
            require(input.capacity()>=id(row,"currentCount"),"Capacity below current parcel count");
            db.update("UPDATE SHELF SET location=?,capacity=?,available=? WHERE shelfId=?",input.location().trim(),input.capacity(),input.available()?1:0,shelfId);
        }
        audit(who,"Shelf saved");
        return db.one("SELECT * FROM SHELF WHERE shelfId=?",shelfId);
    }

    @Transactional
    public void retireShelf(LoginIdentity who,long shelfId) {
        who.roles("ADMIN");
        var shelf=db.one("SELECT * FROM SHELF WHERE shelfId=? FOR UPDATE",shelfId);
        require(id(shelf,"currentCount")==0,"Move assigned parcels before retiring");
        db.update("UPDATE SHELF SET available=0,retired=1 WHERE shelfId=?",shelfId);
        audit(who,"Shelf retired");
    }

    @Transactional
    public Map<String,Object> slot(LoginIdentity who,Long slotId,Slot input) {
        who.roles("ADMIN");
        require(input.startTime().plusMinutes(15).equals(input.endTime()) && input.endTime().isAfter(input.startTime())
                && input.startTime().getSecond()==0 && input.endTime().getSecond()==0
                && input.startTime().getNano()==0 && input.endTime().getNano()==0,"Slot must last exactly 15 minutes");
        require(db.count("SELECT COUNT(*) FROM SERVICE_DAY WHERE serviceDate=? AND working=0",java.sql.Date.valueOf(input.date()))==0,"Station closed on this date");
        var date=java.sql.Date.valueOf(input.date());
        String start=input.startTime().toString(),end=input.endTime().toString();
        if(slotId==null) {
            require(db.count("SELECT COUNT(*) FROM SLOT WHERE slotDate=? AND startTime<? AND endTime>?",date,end,start)==0,"Overlapping slot");
            slotId=db.insert("INSERT INTO SLOT(slotDate,startTime,endTime,capacity,available) VALUES(?,?,?,?,?)","SLOTID",date,start,end,input.capacity(),input.available()?1:0);
        } else {
            var row=db.one("SELECT * FROM SLOT WHERE slotId=? FOR UPDATE",slotId);
            boolean unchanged=BookingService.slotStart(row).equals(input.date().atTime(input.startTime()));
            require(unchanged || db.count("SELECT COUNT(*) FROM BOOKING WHERE slotId=?",slotId)==0,"Cannot change time of a slot with bookings");
            require(unchanged || db.count("SELECT COUNT(*) FROM BOOKING_HOLD WHERE slotId=? AND expiresAt>CURRENT_TIMESTAMP",slotId)==0,"Slot has active holds");
            require(db.count("SELECT COUNT(*) FROM SLOT WHERE slotDate=? AND startTime<? AND endTime>? AND slotId<>?",date,end,start,slotId)==0,"Overlapping slot");
            db.update("UPDATE SLOT SET slotDate=?,startTime=?,endTime=?,capacity=?,available=? WHERE slotId=?",date,start,end,input.capacity(),input.available()?1:0,slotId);
        }
        audit(who,"Slot saved");
        return db.one("SELECT * FROM SLOT WHERE slotId=?",slotId);
    }

    public void disableSlot(LoginIdentity who,long slotId) {
        who.roles("ADMIN");
        require(db.update("UPDATE SLOT SET available=0 WHERE slotId=?",slotId)==1,"Slot not found");
        audit(who,"Slot disabled; existing bookings preserved");
    }

    @Transactional
    public int unlockSlots(LoginIdentity who,LocalDate date) {
        who.roles("ADMIN");
        var d=java.sql.Date.valueOf(date);
        for (int minute=9*60; minute<20*60; minute+=15) {
            String start=String.format("%02d:%02d",minute/60,minute%60);
            String end=String.format("%02d:%02d",(minute+15)/60,(minute+15)%60);
            if (db.count("SELECT COUNT(*) FROM SLOT WHERE slotDate=? AND startTime=?",d,start)==0) {
                db.update("INSERT INTO SLOT(slotDate,startTime,endTime,capacity,available) VALUES(?,?,?,50,1)",d,start,end);
            } else {
                db.update("UPDATE SLOT SET available=1 WHERE slotDate=? AND startTime=?",d,start);
            }
        }
        audit(who,"All slots unlocked for "+date);
        return (int) db.count("SELECT COUNT(*) FROM SLOT WHERE slotDate=? AND available=1",d);
    }

    @Transactional
    public void calendar(LoginIdentity who,Calendar input) {
        who.roles("ADMIN");
        db.update("DELETE FROM SERVICE_DAY WHERE serviceDate=?",java.sql.Date.valueOf(input.date()));
        db.update("INSERT INTO SERVICE_DAY(serviceDate,working) VALUES(?,?)",java.sql.Date.valueOf(input.date()),input.working()?1:0);
        if(!input.working()) db.update("UPDATE SLOT SET available=0 WHERE slotDate=?",java.sql.Date.valueOf(input.date()));
        audit(who,"Service calendar changed");
    }

    public List<Map<String,Object>> logs(LoginIdentity who,LocalDate from,LocalDate to,String actor,Long parcelId,String action) {
        who.roles("ADMIN");
        var args=new java.util.ArrayList<Object>();
        String sql="SELECT * FROM AUDITLOG WHERE 1=1";
        if(from!=null) {sql+=" AND timestamp>=?";args.add(java.sql.Date.valueOf(from));}
        if(to!=null) {sql+=" AND timestamp<?";args.add(java.sql.Date.valueOf(to.plusDays(1)));}
        if(actor!=null && !actor.isBlank()) {sql+=" AND actor=?";args.add(actor);}
        if(parcelId!=null) {sql+=" AND parcelId=?";args.add(parcelId);}
        if(action!=null && !action.isBlank()) {sql+=" AND action LIKE ?";args.add("%"+action+"%");}
        return db.list(sql+" ORDER BY timestamp DESC,logId DESC",args.toArray());
    }

    public List<Map<String,Object>> summary(LoginIdentity who,LocalDate from,LocalDate to) {
        who.roles("ADMIN");
        require(!to.isBefore(from) && java.time.temporal.ChronoUnit.DAYS.between(from,to)<=31,"Select at most 32 days");
        var rows=new java.util.ArrayList<Map<String,Object>>();
        for(var day=from;!day.isAfter(to);day=day.plusDays(1)) {
            var start=java.sql.Timestamp.valueOf(day.atStartOfDay());
            var end=java.sql.Timestamp.valueOf(day.plusDays(1).atStartOfDay());
            long total=db.count("SELECT COUNT(*) FROM BOOKING WHERE slotTime>=? AND slotTime<? AND status<>'Cancelled'",start,end);
            long noShow=db.count("SELECT COUNT(*) FROM BOOKING WHERE slotTime>=? AND slotTime<? AND status='Expired'",start,end);
            var completed=db.list("SELECT startedAt,completedAt FROM BOOKING WHERE slotTime>=? AND slotTime<? AND status='Completed' AND startedAt IS NOT NULL AND completedAt IS NOT NULL",start,end);
            double avg=completed.stream().mapToLong(row->java.time.Duration.between(AccountService.time(row,"startedAt"),AccountService.time(row,"completedAt")).toSeconds()).average().orElse(0)/60;
            rows.add(Map.of("date",day,"intake",db.count("SELECT COUNT(*) FROM PARCEL WHERE intakeAt>=? AND intakeAt<?",start,end),
                    "bookings",total,"noShowRate",total==0?0:(double)noShow/total,"averagePickupMinutes",avg,
                    "overdueCount",db.count("SELECT COUNT(*) FROM PARCEL WHERE readyAt<? AND (releasedAt IS NULL OR releasedAt>=?)",
                            java.sql.Timestamp.valueOf(day.plusDays(1).atStartOfDay().minusHours(72)),end),
                    "incidents",db.count("SELECT COUNT(*) FROM ISSUE WHERE createdAt>=? AND createdAt<?",start,end)));
        }
        return rows;
    }

    public Map<String,Object> metrics(LoginIdentity who) {
        who.roles("ADMIN","STAFF");
        return Map.of("busiestSlots",db.list("""
                SELECT s.startTime,COUNT(*) AS bookings FROM BOOKING b JOIN SLOT s ON s.slotId=b.slotId
                WHERE b.status<>'Cancelled' GROUP BY s.startTime ORDER BY COUNT(*) DESC FETCH FIRST 3 ROWS ONLY
                """),"staffActivity",db.list("SELECT actor,userId,COUNT(*) AS actions FROM AUDITLOG WHERE actor='STAFF' GROUP BY actor,userId"),
                "fullSlots",db.count("SELECT COUNT(*) FROM SLOT WHERE bookedCount>=capacity AND capacity>0"),
                "uptimeSeconds",java.lang.management.ManagementFactory.getRuntimeMXBean().getUptime()/1000,
                "utilizationNote","Activity counts only; utilization percentage needs staff shift records");
    }

    public void audit(LoginIdentity who,String action) {
        db.update("INSERT INTO AUDITLOG(action,actor,userId) VALUES(?,?,?)",action,who.role(),who.userId());
    }

    public static String csv(List<Map<String,Object>> rows) {
        if(rows.isEmpty()) return "";
        var keys=List.copyOf(rows.getFirst().keySet());
        StringBuilder output=new StringBuilder();
        output.append(keys.stream().map(AdministrationService::escape).collect(java.util.stream.Collectors.joining(","))).append("\r\n");
        for(var row:rows) {
            output.append(keys.stream().map(k->escape(row.get(k))).collect(java.util.stream.Collectors.joining(","))).append("\r\n");
        }
        return output.toString();
    }

    private static String escape(Object input) {
        String value=input==null?"":input.toString();
        if(value.stripLeading().matches("^[=+@\\-].*")) value="'"+value;
        return "\""+value.replace("\"","\"\"")+"\"";
    }
}
