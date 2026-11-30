package com.mu88.backend.business.service;

import static com.mu88.backend.business.repository.BusinessRepository.*;
import com.mu88.backend.business.repository.BusinessRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MessageService {
    private final BusinessRepository db;
    private final ObjectProvider<JavaMailSender> mail;
    private final String from;
    private final String host;

    public MessageService(BusinessRepository db, ObjectProvider<JavaMailSender> mail,
                          @Value("${mu88.mail.from:noreply@mu88.local}") String from,
                          @Value("${spring.mail.host:}") String host) {
        this.db = db;
        this.mail = mail;
        this.from = from;
        this.host = host;
    }

    public void enqueue(String email,String subject,String body) {
        db.update("INSERT INTO MAIL_QUEUE(recipient,subject,body) VALUES(?,?,?)",email,subject,body);
    }

    public void notifyCustomer(long customerId,String type,String detail) {
        if (customerId == 0) return;
        var user = db.one("SELECT u.email,u.language FROM USERS u JOIN CUSTOMER c ON c.userId=u.userId WHERE c.customerId=?",customerId);
        String title = title(type,text(user,"language"));
        String message = title + ": " + detail;
        db.update("INSERT INTO NOTIFICATION(type,message,customerId) VALUES(?,?,?)",type,message,customerId);
        enqueue(text(user,"email"),"MU88 - " + title,message);
    }

    private String title(String type,String language) {
        if ("en".equals(language)) return type;
        return switch (type) {
            case "Parcel Arrived" -> "zh-TW".equals(language) ? "包裹已到站" : "包裹已到站";
            case "Ready for Pickup" -> "zh-TW".equals(language) ? "包裹可取件" : "包裹可取件";
            case "Booking Confirmed" -> "zh-TW".equals(language) ? "預約已確認" : "预约已确认";
            case "Booking Reminder" -> "zh-TW".equals(language) ? "取件預約提醒" : "取件预约提醒";
            case "Pickup Overdue" -> "zh-TW".equals(language) ? "包裹逾期提醒" : "包裹逾期提醒";
            case "Issue Update" -> "zh-TW".equals(language) ? "異常處理更新" : "异常处理更新";
            default -> type;
        };
    }

    @Transactional
    public void dispatch() {
        JavaMailSender sender = mail.getIfAvailable();
        if (sender == null || host.isBlank()) return;
        for (var row : db.list("SELECT * FROM MAIL_QUEUE WHERE status='Pending' AND attempts<5 ORDER BY mailId FETCH FIRST 20 ROWS ONLY")) {
            long id = id(row,"mailId");
            if (db.update("UPDATE MAIL_QUEUE SET status='Sending',attempts=attempts+1 WHERE mailId=? AND status='Pending'",id) == 0) continue;
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(from);
                message.setTo(text(row,"recipient"));
                message.setSubject(text(row,"subject"));
                message.setText(text(row,"body"));
                sender.send(message);
                db.update("UPDATE MAIL_QUEUE SET status='Sent',sentAt=CURRENT_TIMESTAMP WHERE mailId=?",id);
            } catch (org.springframework.mail.MailException e) {
                db.update("UPDATE MAIL_QUEUE SET status=CASE WHEN attempts>=5 THEN 'Failed' ELSE 'Pending' END WHERE mailId=?",id);
            }
        }
    }
}
