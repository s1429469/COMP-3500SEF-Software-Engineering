package com.mu88.backend.business.controller;

import com.mu88.backend.business.controller.InputModels.*;
import com.mu88.backend.business.repository.BusinessRepository;
import com.mu88.backend.business.service.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class BusinessController {
    private final AccountService accounts;
    private final ParcelService parcels;
    private final BookingService bookings;
    private final IssueService issues;
    private final AdministrationService admin;
    private final BusinessRepository db;
    private final QrCodeService qr;

    public BusinessController(AccountService accounts,ParcelService parcels,BookingService bookings,
                              IssueService issues,AdministrationService admin,BusinessRepository db,
                              QrCodeService qr) {
        this.accounts=accounts; this.parcels=parcels; this.bookings=bookings;
        this.issues=issues; this.admin=admin; this.db=db; this.qr=qr;
    }

    private LoginIdentity who(HttpServletRequest request) {
        return accounts.identify(request.getHeader("Authorization"));
    }
    private Map<String,String> ok() {return Map.of("message","Success");}

    @PostMapping("/auth/code")
    public Object code(@Valid @RequestBody Email input) {return accounts.requestCode(input.email());}
    @PostMapping("/auth/register")
    public Object register(@Valid @RequestBody Registration input) {return accounts.register(input);}
    @PostMapping("/auth/login")
    public Object login(@Valid @RequestBody Login input) {return accounts.login(input);}
    @PostMapping("/auth/logout")
    public Object logout(HttpServletRequest r) {who(r);accounts.logout(r.getHeader("Authorization"));return ok();}
    @GetMapping("/me")
    public Object me(HttpServletRequest r) {return accounts.profile(who(r).userId());}
    @PutMapping("/me")
    public Object profile(HttpServletRequest r,@Valid @RequestBody Profile input) {return accounts.saveProfile(who(r),input);}
    @PutMapping("/me/password")
    public Object password(HttpServletRequest r,@Valid @RequestBody Password input) {accounts.password(who(r),input);return ok();}

    @GetMapping("/parcels")
    public Object parcels(HttpServletRequest r,@RequestParam(required=false) String tracking,
                          @RequestParam(required=false) Long customerId,@RequestParam(defaultValue="false") boolean history,
                          @RequestParam(defaultValue="false") boolean overdue) {
        return parcels.list(who(r),tracking,customerId,history,overdue);
    }
    @GetMapping("/parcels/{id}")
    public Object parcel(HttpServletRequest r,@PathVariable long id) {return parcels.detail(who(r),id);}
    @PostMapping("/parcels/tracking")
    public Object tracking(HttpServletRequest r,@Valid @RequestBody Tracking input) {return parcels.registerTracking(who(r),input);}
    @PostMapping("/staff/parcels/intake")
    public Object intake(HttpServletRequest r,@Valid @RequestBody Tracking input) {return parcels.intake(who(r),input);}
    @PutMapping("/staff/parcels/{id}/shelf")
    public Object shelving(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Shelving input) {return parcels.shelve(who(r),id,input.shelfId());}
    @PostMapping("/staff/parcels/{id}/contacts")
    public Object contact(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Contact input) {parcels.contact(who(r),id,input);return ok();}
    @PostMapping("/staff/parcels/{id}/storage")
    public Object storage(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Storage input) {parcels.storage(who(r),id,input);return ok();}

    @GetMapping("/slots")
    public Object slots(HttpServletRequest r,@RequestParam(required=false) LocalDate date,@RequestParam(defaultValue="7") int days) {
        who(r);return bookings.slots(date==null?LocalDate.now():date,days);
    }
    @PostMapping("/bookings/holds")
    public Object hold(HttpServletRequest r,@Valid @RequestBody Hold input) {return bookings.hold(who(r),input);}
    @DeleteMapping("/bookings/holds/{holdId}")
    public Object releaseHold(HttpServletRequest r,@PathVariable String holdId) {bookings.releaseHold(who(r),holdId);return ok();}
    @PostMapping("/bookings")
    public Object confirm(HttpServletRequest r,@Valid @RequestBody Confirmation input) {return bookings.confirm(who(r),input.holdId());}
    @GetMapping("/bookings")
    public Object bookings(HttpServletRequest r,@RequestParam(required=false) LocalDate date,@RequestParam(required=false) String status) {return bookings.list(who(r),date,status);}
    @GetMapping("/staff/bookings/slots")
    public Object groupedBookings(HttpServletRequest r,@RequestParam(required=false) LocalDate date,
                                  @RequestParam(required=false) String status) {
        return bookings.groups(who(r),date==null?LocalDate.now():date,status);
    }
    @GetMapping("/bookings/{id}")
    public Object booking(HttpServletRequest r,@PathVariable long id) {return bookings.detail(who(r),id);}
    @GetMapping(value="/bookings/{id}/qr", produces="image/png")
    public ResponseEntity<byte[]> bookingQr(HttpServletRequest r,@PathVariable long id) {
        var who = who(r);
        bookings.accessible(who,id,false);
        return ResponseEntity.ok().header("Cache-Control","no-store")
                .header("X-Content-Type-Options","nosniff").body(qr.png("MU88-BOOKING-"+id,240));
    }
    @PostMapping("/bookings/{id}/cancel")
    public Object cancel(HttpServletRequest r,@PathVariable long id) {bookings.cancel(who(r),id);return ok();}
    @PutMapping("/bookings/{id}/slot")
    public Object reschedule(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Reschedule input) {return bookings.reschedule(who(r),id,input.slotId());}
    @PostMapping("/staff/bookings/{id}/start")
    public Object start(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody StartPickup input) {return bookings.start(who(r),id,input.email());}
    @PostMapping("/bookings/{id}/handover")
    public Object handover(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Handover input) {bookings.handover(who(r),id,input.trackingNumber());return ok();}

    @GetMapping("/issues")
    public Object issues(HttpServletRequest r) {return issues.list(who(r));}
    @GetMapping("/issues/{id}")
    public Object issue(HttpServletRequest r,@PathVariable long id) {return issues.detail(who(r),id);}
    @PostMapping(value="/issues/{id}/attachments",consumes="multipart/form-data")
    public Object attach(HttpServletRequest r,@PathVariable long id,
                         @RequestParam org.springframework.web.multipart.MultipartFile file) throws java.io.IOException {
        return issues.attach(who(r),id,file);
    }
    @GetMapping("/issues/{id}/attachments/{attachmentId}")
    public ResponseEntity<byte[]> attachment(HttpServletRequest r,@PathVariable long id,@PathVariable long attachmentId) {
        byte[] bytes=issues.attachment(who(r),id,attachmentId);
        var metadata=db.one("SELECT contentType FROM ISSUE_ATTACHMENT WHERE attachmentId=? AND issueId=?",attachmentId,id);
        return ResponseEntity.ok().header("Content-Type",BusinessRepository.text(metadata,"contentType"))
                .header("X-Content-Type-Options","nosniff").header("Cache-Control","no-store").body(bytes);
    }
    @PostMapping("/issues")
    public Object report(HttpServletRequest r,@Valid @RequestBody IssueReport input) {return issues.report(who(r),input);}
    @PostMapping("/staff/issues/{id}/notes")
    public Object investigate(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Investigation input) {issues.investigate(who(r),id,input);return ok();}
    @PostMapping("/staff/issues/{id}/resolve")
    public Object resolve(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Resolution input) {issues.resolve(who(r),id,input.outcome());return ok();}
    @PostMapping("/staff/issues/{id}/communicate")
    public Object communicate(HttpServletRequest r,@PathVariable long id) {issues.communicateResolution(who(r),id);return ok();}
    @PostMapping("/staff/issues/{id}/close")
    public Object close(HttpServletRequest r,@PathVariable long id) {issues.close(who(r),id);return ok();}
    @PostMapping("/staff/issues/{id}/accept-damage")
    public Object damage(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody DamageAcceptance input) {issues.acceptDamage(who(r),id,input.decision());return ok();}

    @GetMapping("/notifications")
    public Object notifications(HttpServletRequest r) {
        var identity=who(r);identity.roles("CUSTOMER");
        return db.list("SELECT notificationId,type,message,sentAt FROM NOTIFICATION WHERE customerId=? ORDER BY notificationId DESC",identity.customerId());
    }
    @GetMapping("/shelves")
    public Object shelves(HttpServletRequest r) {return admin.shelves(who(r));}
    @PostMapping("/admin/shelves")
    public Object addShelf(HttpServletRequest r,@Valid @RequestBody Shelf input) {return admin.shelf(who(r),null,input);}
    @PostMapping("/admin/shelves/layout")
    public Object shelfLayout(HttpServletRequest r,@Valid @RequestBody ShelfLayout input) {return admin.layout(who(r),input);}
    @PutMapping("/admin/shelves/{id}")
    public Object editShelf(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Shelf input) {return admin.shelf(who(r),id,input);}
    @DeleteMapping("/admin/shelves/{id}")
    public Object deleteShelf(HttpServletRequest r,@PathVariable long id) {admin.retireShelf(who(r),id);return ok();}
    @PostMapping("/admin/slots")
    public Object addSlot(HttpServletRequest r,@Valid @RequestBody Slot input) {return admin.slot(who(r),null,input);}
    @PutMapping("/admin/slots/{id}")
    public Object editSlot(HttpServletRequest r,@PathVariable long id,@Valid @RequestBody Slot input) {return admin.slot(who(r),id,input);}
    @DeleteMapping("/admin/slots/{id}")
    public Object deleteSlot(HttpServletRequest r,@PathVariable long id) {admin.disableSlot(who(r),id);return ok();}
    @PostMapping("/admin/slots/unlock")
    public Object unlockSlots(HttpServletRequest r,@RequestParam LocalDate date) {
        return Map.of("updated", admin.unlockSlots(who(r), date));
    }
    @PutMapping("/admin/calendar")
    public Object calendar(HttpServletRequest r,@Valid @RequestBody Calendar input) {admin.calendar(who(r),input);return ok();}
    @PostMapping("/admin/staff")
    public Object staff(HttpServletRequest r,@Valid @RequestBody StaffAccount input) {return accounts.addStaff(who(r),input);}
    @GetMapping("/admin/logs")
    public Object logs(HttpServletRequest r,@RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate to,
                       @RequestParam(required=false) String actor,@RequestParam(required=false) Long parcelId,@RequestParam(required=false) String action) {
        return admin.logs(who(r),from,to,actor,parcelId,action);
    }
    @GetMapping("/admin/logs.csv")
    public ResponseEntity<String> csv(HttpServletRequest r,@RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate to,
                       @RequestParam(required=false) String actor,@RequestParam(required=false) Long parcelId,@RequestParam(required=false) String action) {
        return ResponseEntity.ok().header("Content-Type","text/csv; charset=UTF-8")
                .header("Content-Disposition","attachment; filename=mu88-audit.csv")
                .body(AdministrationService.csv(admin.logs(who(r),from,to,actor,parcelId,action)));
    }
    @GetMapping("/admin/summary")
    public Object summary(HttpServletRequest r,@RequestParam LocalDate from,@RequestParam LocalDate to) {return admin.summary(who(r),from,to);}
    @GetMapping("/admin/metrics")
    public Object metrics(HttpServletRequest r) {var identity=who(r);identity.roles("ADMIN");return admin.metrics(identity);}
    @GetMapping("/staff/dashboard")
    public Object dashboard(HttpServletRequest r) {var identity=who(r);identity.roles("STAFF");return admin.metrics(identity);}
    @GetMapping("/admin/mail")
    public Object mail(HttpServletRequest r) {
        who(r).roles("ADMIN");
        return db.list("SELECT mailId,recipient,subject,status,attempts,createdAt,sentAt FROM MAIL_QUEUE ORDER BY mailId DESC");
    }
}
