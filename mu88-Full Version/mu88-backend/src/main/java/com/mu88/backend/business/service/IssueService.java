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
public class IssueService {
    private final BusinessRepository db;
    private final ParcelService parcels;
    private final BookingService bookings;
    private final MessageService messages;

    public IssueService(BusinessRepository db,ParcelService parcels,BookingService bookings,MessageService messages) {
        this.db=db; this.parcels=parcels; this.bookings=bookings; this.messages=messages;
    }

    public List<Map<String,Object>> list(LoginIdentity who) {
        String sql="SELECT i.*,p.trackingNumber,p.customerId FROM ISSUE i JOIN PARCEL p ON p.parcelId=i.parcelId";
        if ("CUSTOMER".equals(who.role())) return db.list(sql+" WHERE p.customerId=? ORDER BY i.issueId DESC",who.customerId());
        who.roles("STAFF","ADMIN");
        return db.list(sql+" ORDER BY i.issueId DESC");
    }

    public Map<String,Object> detail(LoginIdentity who,long issueId) {
        var issue=db.one("SELECT * FROM ISSUE WHERE issueId=?",issueId);
        parcels.accessible(who,id(issue,"parcelId"),false);
        var result=new java.util.LinkedHashMap<>(issue);
        result.put("notes",db.list("SELECT message,evidence,createdAt,userId FROM ISSUE_NOTE WHERE issueId=? ORDER BY noteId",issueId));
        result.put("attachments",db.list("SELECT attachmentId,fileName,contentType,createdAt FROM ISSUE_ATTACHMENT WHERE issueId=? ORDER BY attachmentId",issueId));
        return result;
    }

    @Transactional
    public Map<String,Object> attach(LoginIdentity who,long issueId,org.springframework.web.multipart.MultipartFile file) throws java.io.IOException {
        who.roles("CUSTOMER","STAFF");
        var issue=db.one("SELECT * FROM ISSUE WHERE issueId=? FOR UPDATE",issueId);
        parcels.accessible(who,id(issue,"parcelId"),false);
        require(!"Closed".equals(text(issue,"status")),"Closed issue cannot accept attachments");
        require(file.getSize()>0 && file.getSize()<=2*1024*1024,"Image must be at most 2 MB");
        require(db.count("SELECT COUNT(*) FROM ISSUE_ATTACHMENT WHERE issueId=?",issueId)<10,"At most ten images per issue");
        byte[] bytes=file.getBytes();
        String type;
        try(var stream=javax.imageio.ImageIO.createImageInputStream(new java.io.ByteArrayInputStream(bytes))) {
            var readers=javax.imageio.ImageIO.getImageReaders(stream);
            require(readers.hasNext(),"Only PNG or JPEG images are supported");
            var reader=readers.next();
            try {
                reader.setInput(stream);
                String format=reader.getFormatName().toLowerCase(java.util.Locale.ROOT);
                require(java.util.List.of("png","jpeg","jpg").contains(format),"Only PNG or JPEG images are supported");
                require(reader.getWidth(0)<=4000 && reader.getHeight(0)<=4000,"Image dimensions must not exceed 4000 pixels");
                type="png".equals(format)?"image/png":"image/jpeg";
            } finally {reader.dispose();}
        }
        String name=file.getOriginalFilename()==null?"evidence":file.getOriginalFilename().replace('\\','/');
        name=name.substring(name.lastIndexOf('/')+1).replaceAll("[\\r\\n]","");
        if(name.isBlank()) name="evidence";
        if(name.length()>120) name=name.substring(name.length()-120);
        long attachment=db.insert("INSERT INTO ISSUE_ATTACHMENT(issueId,fileName,contentType,content) VALUES(?,?,?,?)",
                "ATTACHMENTID",issueId,name,type,bytes);
        return Map.of("attachmentId",attachment,"fileName",name);
    }

    public byte[] attachment(LoginIdentity who,long issueId,long attachmentId) {
        detail(who,issueId);
        db.one("SELECT attachmentId FROM ISSUE_ATTACHMENT WHERE attachmentId=? AND issueId=?",attachmentId,issueId);
        return db.bytes("SELECT content FROM ISSUE_ATTACHMENT WHERE attachmentId=? AND issueId=?",attachmentId,issueId);
    }

    @Transactional
    public Map<String,Object> report(LoginIdentity who,IssueReport input) {
        who.roles("CUSTOMER","STAFF");
        var first=parcels.accessible(who,input.parcelId(),false);
        long bookingId=id(first,"bookingId");
        require(bookingId>0,"Issue requires an active pickup booking");
        var booking=bookings.accessible(who,bookingId,true);
        require("In Progress".equals(text(booking,"status")),"Issue must be reported during pickup");
        var parcel=parcels.accessible(who,input.parcelId(),true);
        require(id(parcel,"bookingId")==bookingId && "Being Released".equals(text(parcel,"status")),"Parcel cannot be reported");
        require(db.count("SELECT COUNT(*) FROM ISSUE WHERE parcelId=? AND status<>'Closed'",input.parcelId())==0,"Open issue already exists");
        long issue=db.insert("""
                INSERT INTO ISSUE(type,description,parcelId,staffId,bookingId,responseDue)
                VALUES(?,?,?,?,?,?)
                ""","ISSUEID",input.type(),input.description(),input.parcelId(),who.staffId()==0?null:who.staffId(),
                bookingId,java.sql.Date.valueOf(responseDue()));
        db.update("INSERT INTO ISSUE_NOTE(issueId,userId,message,evidence) VALUES(?,?,?,?)",issue,who.userId(),input.description(),input.evidence());
        parcels.event(who,input.parcelId(),text(parcel,"status"),text(parcel,"status"),"Issue ISS-"+issue+" reported; normal handover blocked");
        messages.notifyCustomer(id(parcel,"customerId"),"Issue Update","ISS-"+issue+" acknowledged; response due "+responseDue());
        bookings.completeIfFinished(bookingId);
        return detail(who,issue);
    }

    private java.time.LocalDate responseDue() {
        var day=java.time.LocalDate.now();
        int working=0;
        while(working<7) {
            day=day.plusDays(1);
            var calendar=db.list("SELECT working FROM SERVICE_DAY WHERE serviceDate=?",java.sql.Date.valueOf(day));
            boolean isWorking=calendar.isEmpty()? day.getDayOfWeek().getValue()<=5 : id(calendar.getFirst(),"working")==1;
            if(isWorking) working++;
        }
        return day;
    }

    @Transactional
    public void investigate(LoginIdentity who,long issueId,Investigation input) {
        who.roles("STAFF");
        var issue=db.one("SELECT * FROM ISSUE WHERE issueId=? FOR UPDATE",issueId);
        require(List.of("Open","Under Investigation").contains(text(issue,"status")),"Issue no longer under investigation");
        db.update("UPDATE ISSUE SET status='Under Investigation',staffId=? WHERE issueId=?",who.staffId(),issueId);
        db.update("INSERT INTO ISSUE_NOTE(issueId,userId,message,evidence) VALUES(?,?,?,?)",issueId,who.userId(),input.message(),input.evidence());
        communicate(issue,input.message());
        db.update("UPDATE ISSUE SET responseDue=? WHERE issueId=?",java.sql.Date.valueOf(responseDue()),issueId);
    }

    @Transactional
    public void resolve(LoginIdentity who,long issueId,String outcome) {
        who.roles("STAFF");
        var issue=db.one("SELECT * FROM ISSUE WHERE issueId=? FOR UPDATE",issueId);
        require(List.of("Open","Under Investigation").contains(text(issue,"status")),"Issue cannot be resolved");
        db.update("UPDATE ISSUE SET status='Resolved',outcome=?,staffId=?,communicatedAt=NULL WHERE issueId=?",outcome,who.staffId(),issueId);
        db.update("INSERT INTO ISSUE_NOTE(issueId,userId,message) VALUES(?,?,?)",issueId,who.userId(),outcome);
    }

    @Transactional
    public void communicateResolution(LoginIdentity who,long issueId) {
        who.roles("STAFF");
        var issue=db.one("SELECT * FROM ISSUE WHERE issueId=? FOR UPDATE",issueId);
        require("Resolved".equals(text(issue,"status")) && !text(issue,"outcome").isBlank(),"Record a resolution first");
        communicate(issue,text(issue,"outcome"));
        db.update("INSERT INTO ISSUE_NOTE(issueId,userId,message) VALUES(?,?,?)",issueId,who.userId(),
                "Staff confirmed outcome communicated directly to customer; email copy queued");
    }

    private void communicate(Map<String,Object> issue,String message) {
        var parcel=db.one("SELECT customerId FROM PARCEL WHERE parcelId=?",id(issue,"parcelId"));
        messages.notifyCustomer(id(parcel,"customerId"),"Issue Update","ISS-"+id(issue,"issueId")+" / "+message);
        db.update("UPDATE ISSUE SET communicatedAt=CURRENT_TIMESTAMP WHERE issueId=?",id(issue,"issueId"));
    }

    @Transactional
    public void close(LoginIdentity who,long issueId) {
        who.roles("STAFF");
        var issue=db.one("SELECT * FROM ISSUE WHERE issueId=? FOR UPDATE",issueId);
        require("Resolved".equals(text(issue,"status")) && value(issue,"communicatedAt")!=null,"Resolution must be recorded and communicated first");
        var parcel=parcels.accessible(who,id(issue,"parcelId"),true);
        // Unreleased issue parcels return to Ready/Registered, not to a completed pickup session.
        if("Being Released".equals(text(parcel,"status"))) {
            String status=id(parcel,"shelfId")>0?"Ready":"Registered";
            db.update("UPDATE PARCEL SET status=?,bookingId=NULL WHERE parcelId=?",status,id(parcel,"parcelId"));
            parcels.event(who,id(parcel,"parcelId"),"Being Released",status,"Issue closed; arrange a new pickup if needed");
        }
        db.update("UPDATE ISSUE SET status='Closed' WHERE issueId=?",issueId);
        if(id(issue,"bookingId")>0) bookings.completeIfFinished(id(issue,"bookingId"));
    }

    @Transactional
    public void acceptDamage(LoginIdentity who,long issueId,String decision) {
        who.roles("STAFF");
        var first=db.one("SELECT * FROM ISSUE WHERE issueId=?",issueId);
        long bookingId=id(first,"bookingId");
        if(bookingId>0) bookings.accessible(who,bookingId,true);
        var issue=db.one("SELECT * FROM ISSUE WHERE issueId=? FOR UPDATE",issueId);
        require("Damaged".equals(text(issue,"type")) && !"Closed".equals(text(issue,"status")),"Only open damage issues allow acceptance");
        var parcel=parcels.accessible(who,id(issue,"parcelId"),true);
        require("Being Released".equals(text(parcel,"status")),"Parcel already handed over or not in pickup");
        db.update("INSERT INTO ISSUE_NOTE(issueId,userId,message) VALUES(?,?,?)",issueId,who.userId(),"Customer accepted damaged parcel: "+decision);
        bookings.release(who,parcel);
        if(bookingId>0) bookings.completeIfFinished(bookingId);
    }
}
