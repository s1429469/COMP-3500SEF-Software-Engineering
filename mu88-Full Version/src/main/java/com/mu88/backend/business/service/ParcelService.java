package com.mu88.backend.business.service;

import static com.mu88.backend.business.repository.BusinessRepository.*;
import static com.mu88.backend.business.service.BusinessFailure.require;
import com.mu88.backend.business.controller.InputModels.*;
import com.mu88.backend.business.repository.BusinessRepository;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ParcelService {
    private final BusinessRepository db;
    private final MessageService messages;
    private static final String VIEW = """
            SELECT p.*,s.location,c.studentId,u.name AS customerName,
            CASE WHEN p.customerId IS NULL THEN 1 ELSE 0 END AS unmatched,
            (SELECT COUNT(*) FROM ISSUE i WHERE i.parcelId=p.parcelId AND i.status<>'Closed') AS openIssues
            FROM PARCEL p LEFT JOIN SHELF s ON s.shelfId=p.shelfId
            LEFT JOIN CUSTOMER c ON c.customerId=p.customerId LEFT JOIN USERS u ON u.userId=c.userId
            """;

    public ParcelService(BusinessRepository db,MessageService messages) {
        this.db=db;
        this.messages=messages;
    }

    public List<Map<String,Object>> list(LoginIdentity who,String tracking,Long customerId,boolean history,boolean overdue) {
        String sql=VIEW+" WHERE 1=1";
        var args=new java.util.ArrayList<Object>();
        if ("CUSTOMER".equals(who.role())) {
            sql+=" AND p.customerId=?";
            args.add(who.customerId());
        } else {
            who.roles("STAFF","ADMIN");
            if (customerId!=null) { sql+=" AND p.customerId=?"; args.add(customerId); }
        }
        if (tracking!=null && !tracking.isBlank()) { sql+=" AND p.trackingNumber LIKE ?"; args.add("%"+tracking+"%"); }
        if (history) sql+=" AND p.status='Released'";
        if (overdue) sql+=" AND p.overdue=1 AND p.status<>'Released'";
        return db.list(sql+" ORDER BY p.parcelId DESC",args.toArray());
    }

    public Map<String,Object> detail(LoginIdentity who,long parcelId) {
        accessible(who,parcelId,false);
        var row=new java.util.LinkedHashMap<>(db.one(VIEW+" WHERE p.parcelId=?",parcelId));
        row.put("history",db.list("SELECT status,createdAt,note FROM PARCEL_EVENT WHERE parcelId=? ORDER BY eventId",parcelId));
        row.put("contacts",db.list("SELECT contactId,message,responded,createdAt FROM OVERDUE_CONTACT WHERE parcelId=? ORDER BY contactId",parcelId));
        return row;
    }

    public Map<String,Object> accessible(LoginIdentity who,long parcelId,boolean lock) {
        var row=db.one("SELECT * FROM PARCEL WHERE parcelId=?"+(lock?" FOR UPDATE":""),parcelId);
        if ("CUSTOMER".equals(who.role())) {
            if (id(row,"customerId")!=who.customerId()) throw new BusinessFailure(404,"Parcel not found");
        } else who.roles("STAFF","ADMIN");
        return row;
    }

    @Transactional
    public Map<String,Object> registerTracking(LoginIdentity who,Tracking input) {
        who.roles("CUSTOMER");
        var rows=db.list("SELECT * FROM PARCEL WHERE trackingNumber=? FOR UPDATE",input.trackingNumber().trim());
        long parcelId;
        if (rows.isEmpty()) {
            parcelId=db.insert("""
                    INSERT INTO PARCEL(trackingNumber,sender,description,status,customerId)
                    VALUES(?,?,?,'Awaiting Arrival',?)
                    ""","PARCELID",input.trackingNumber().trim(),input.sender(),input.description(),who.customerId());
            event(who,parcelId,"","Awaiting Arrival","Tracking number registered");
        } else {
            var row=rows.getFirst();
            parcelId=id(row,"parcelId");
            require(id(row,"customerId")==0 || id(row,"customerId")==who.customerId(),"Tracking number is unavailable");
            if (id(row,"customerId")==0) {
                db.update("UPDATE PARCEL SET customerId=? WHERE parcelId=?",who.customerId(),parcelId);
                event(who,parcelId,text(row,"status"),text(row,"status"),"Unmatched parcel linked");
                messages.notifyCustomer(who.customerId(),id(row,"shelfId")==0?"Parcel Arrived":"Ready for Pickup",input.trackingNumber());
            }
        }
        return detail(who,parcelId);
    }

    @Transactional
    public Map<String,Object> intake(LoginIdentity who,Tracking input) {
        who.roles("STAFF");
        var rows=db.list("SELECT * FROM PARCEL WHERE trackingNumber=? FOR UPDATE",input.trackingNumber().trim());
        long parcelId;
        if (rows.isEmpty()) {
            parcelId=db.insert("""
                    INSERT INTO PARCEL(trackingNumber,sender,description,status,intakeAt,intakeStaffId)
                    VALUES(?,?,?,'Registered',CURRENT_TIMESTAMP,?)
                    ""","PARCELID",input.trackingNumber().trim(),input.sender(),input.description(),who.staffId());
            event(who,parcelId,"","Registered","Unmatched intake");
        } else {
            var row=rows.getFirst();
            parcelId=id(row,"parcelId");
            if ("Awaiting Arrival".equals(text(row,"status"))) {
                db.update("""
                        UPDATE PARCEL SET status='Registered',intakeAt=CURRENT_TIMESTAMP,intakeStaffId=?,
                        sender=COALESCE(?,sender),description=COALESCE(?,description) WHERE parcelId=?
                        """,who.staffId(),input.sender(),input.description(),parcelId);
                event(who,parcelId,"Awaiting Arrival","Registered","Physical parcel received");
                messages.notifyCustomer(id(row,"customerId"),"Parcel Arrived",input.trackingNumber());
            } else {
                require(List.of("Registered","Ready").contains(text(row,"status")),"Parcel cannot be checked in again");
            }
        }
        return detail(who,parcelId);
    }

    @Transactional
    public Map<String,Object> shelve(LoginIdentity who,long parcelId,long shelfId) {
        who.roles("STAFF");
        var parcel=accessible(who,parcelId,true);
        require(List.of("Registered","Ready").contains(text(parcel,"status")),"Parcel cannot be shelved");
        require(id(parcel,"bookingId")==0 && !reserved(parcelId),"Reserved parcel cannot be moved");
        require(db.count("SELECT COUNT(*) FROM ISSUE WHERE parcelId=? AND status<>'Closed'",parcelId)==0,"Parcel has an open issue");
        var shelf=db.one("SELECT * FROM SHELF WHERE shelfId=? FOR UPDATE",shelfId);
        require(id(shelf,"available")==1 && id(shelf,"retired")==0,"Shelf unavailable");
        if (id(parcel,"shelfId")==shelfId) return detail(who,parcelId);
        require(db.update("UPDATE SHELF SET currentCount=currentCount+1 WHERE shelfId=? AND currentCount<capacity",shelfId)==1,"Shelf full");
        freeShelf(id(parcel,"shelfId"));
        db.update("UPDATE PARCEL SET shelfId=?,status='Ready',readyAt=COALESCE(readyAt,CURRENT_TIMESTAMP) WHERE parcelId=?",shelfId,parcelId);
        event(who,parcelId,text(parcel,"status"),"Ready","Shelf "+text(shelf,"location"));
        messages.notifyCustomer(id(parcel,"customerId"),"Ready for Pickup",text(parcel,"trackingNumber")+" / "+text(shelf,"location"));
        return detail(who,parcelId);
    }

    public boolean reserved(long parcelId) {
        return db.count("""
                SELECT COUNT(*) FROM HOLD_PARCEL hp JOIN BOOKING_HOLD h ON h.holdId=hp.holdId
                WHERE hp.parcelId=? AND h.expiresAt>CURRENT_TIMESTAMP
                """,parcelId)>0;
    }

    public void freeShelf(long shelfId) {
        if (shelfId!=0) require(db.update("UPDATE SHELF SET currentCount=currentCount-1 WHERE shelfId=? AND currentCount>0",shelfId)==1,"Shelf count inconsistent");
    }

    public void event(LoginIdentity who,long parcelId,String before,String after,String note) {
        db.update("INSERT INTO PARCEL_EVENT(parcelId,status,userId,note) VALUES(?,?,?,?)",parcelId,after,who.userId(),note);
        Object shelf=db.one("SELECT s.location FROM PARCEL p LEFT JOIN SHELF s ON s.shelfId=p.shelfId WHERE p.parcelId=?",parcelId).get("LOCATION");
        if(shelf==null) {
            var previous=db.list("SELECT shelfLocation FROM AUDITLOG WHERE parcelId=? AND shelfLocation IS NOT NULL ORDER BY logId DESC FETCH FIRST 1 ROWS ONLY",parcelId);
            if(!previous.isEmpty()) shelf=value(previous.getFirst(),"shelfLocation");
        }
        db.update("""
                INSERT INTO AUDITLOG(action,actor,userId,parcelId,beforeStatus,afterStatus,shelfLocation)
                VALUES(?,?,?,?,?,?,?)
                """,note,who.role(),who.userId(),parcelId,before,after,shelf);
    }

    @Transactional
    public void contact(LoginIdentity who,long parcelId,Contact input) {
        who.roles("STAFF");
        var parcel=accessible(who,parcelId,true);
        require(id(parcel,"overdue")==1 && !"Released".equals(text(parcel,"status")),"Parcel is not overdue");
        require(id(parcel,"customerId")>0,"Parcel has no customer contact");
        db.update("INSERT INTO OVERDUE_CONTACT(parcelId,staffId,message,responded) VALUES(?,?,?,?)",parcelId,who.staffId(),input.message(),input.responded()?1:0);
        messages.notifyCustomer(id(parcel,"customerId"),"Pickup Overdue",input.message());
        event(who,parcelId,text(parcel,"status"),text(parcel,"status"),"Overdue contact recorded");
    }

    @Transactional
    public void storage(LoginIdentity who,long parcelId,Storage input) {
        who.roles("STAFF","ADMIN");
        var parcel=accessible(who,parcelId,true);
        require(id(parcel,"overdue")==1 && !List.of("Released","Being Released","In Storage").contains(text(parcel,"status")),"Parcel cannot move to storage");
        require(db.count("SELECT COUNT(*) FROM OVERDUE_CONTACT WHERE parcelId=? AND responded=0",parcelId)>=2,"Two unanswered contacts required");
        require(db.count("SELECT COUNT(*) FROM OVERDUE_CONTACT WHERE parcelId=? AND responded=1",parcelId)==0,"Customer responded; arrange pickup");
        require(id(parcel,"bookingId")==0 && !reserved(parcelId),"Cancel reservation before storage");
        freeShelf(id(parcel,"shelfId"));
        db.update("UPDATE PARCEL SET status='In Storage',shelfId=NULL,storageLocation=? WHERE parcelId=?",input.location(),parcelId);
        event(who,parcelId,text(parcel,"status"),"In Storage","Escalated to administrator; storage "+input.location());
        db.update("INSERT INTO AUDITLOG(action,actor,userId,parcelId) VALUES('Overdue storage escalation','ADMIN follow-up',?,?)",who.userId(),parcelId);
    }
}
