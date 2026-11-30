package com.mu88.backend.business.service;

import static com.mu88.backend.business.repository.BusinessRepository.*;
import static com.mu88.backend.business.service.BusinessFailure.require;

import com.mu88.backend.business.controller.InputModels.*;
import com.mu88.backend.business.repository.BusinessRepository;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {
    private final BusinessRepository db;
    private final MessageService messages;

    public AccountService(BusinessRepository db, MessageService messages) {
        this.db = db;
        this.messages = messages;
    }

    @Transactional(noRollbackFor=BusinessFailure.class)
    public Map<String, Object> requestCode(String rawEmail) {
        String email = normalize(rawEmail);
        if (db.count("SELECT COUNT(*) FROM USERS WHERE LOWER(email)=?", email) > 0) {
            return Map.of("message", "If registration is available, a verification email will be sent");
        }
        var codes = db.list("SELECT * FROM EMAIL_CODE WHERE email=? FOR UPDATE", email);
        LocalDateTime now = LocalDateTime.now();
        if (!codes.isEmpty()) {
            require(time(codes.getFirst(), "requestedAt").isBefore(now.minusMinutes(1)),
                    "Please wait one minute before requesting another code");
        }
        String code = PasswordCodec.otp();
        db.update("DELETE FROM EMAIL_CODE WHERE email=?", email);
        db.update("INSERT INTO EMAIL_CODE(email,codeHash,expiresAt,attempts,requestedAt) VALUES(?,?,?,0,?)",
                email, PasswordCodec.digest(email + ":" + code), Timestamp.valueOf(now.plusMinutes(10)), Timestamp.valueOf(now));
        messages.enqueue(email, "MU88 verification", "Your verification code is " + code + ". It expires in 10 minutes.");
        return Map.of("message", "If registration is available, a verification email will be sent");
    }

    @Transactional(noRollbackFor=BusinessFailure.class)
    public Map<String, Object> register(Registration input) {
        String email = normalize(input.email());
        var code = db.one("SELECT * FROM EMAIL_CODE WHERE email=? FOR UPDATE", email);
        require(time(code,"expiresAt").isAfter(LocalDateTime.now()) && id(code,"attempts") < 5, "Verification expired; request a new code");
        if (!PasswordCodec.digest(email + ":" + input.code()).equals(text(code,"codeHash"))) {
            db.update("UPDATE EMAIL_CODE SET attempts=attempts+1 WHERE email=?",email);
            throw new BusinessFailure(400,"Invalid verification code");
        }
        require(db.count("SELECT COUNT(*) FROM USERS WHERE LOWER(email)=?", email) == 0, "Email already registered");
        require(db.count("SELECT COUNT(*) FROM CUSTOMER WHERE studentId=?",input.studentId()) == 0, "Student ID already registered");
        long user = db.insert("INSERT INTO USERS(email,name,password,role) VALUES(?,?,?,'CUSTOMER')","USERID",
                email,input.name(),PasswordCodec.encode(input.password()));
        db.update("INSERT INTO CUSTOMER(studentId,userId) VALUES(?,?)",input.studentId(),user);
        db.update("DELETE FROM EMAIL_CODE WHERE email=?",email);
        return Map.of("userId",user,"message","Registration complete");
    }

    @Transactional(noRollbackFor=BusinessFailure.class)
    public Map<String,Object> login(Login input) {
        var users = db.list("SELECT * FROM USERS WHERE LOWER(email)=? FOR UPDATE",normalize(input.email()));
        if (users.isEmpty()) {
            throw new BusinessFailure(401,"Invalid email or password");
        }
        var user = users.getFirst();
        long userId = id(user,"userId");
        LocalDateTime until = time(user,"lockedUntil");
        if (until != null && until.isAfter(LocalDateTime.now())) {
            throw new BusinessFailure(423,"Account locked for 15 minutes");
        }
        if (!PasswordCodec.matches(input.password(),text(user,"password"))) {
            long failures = until != null ? 1 : id(user,"failedAttempts") + 1;
            db.update("UPDATE USERS SET failedAttempts=?,lockedUntil=? WHERE userId=?",failures,
                    failures >= 3 ? Timestamp.valueOf(LocalDateTime.now().plusMinutes(15)) : null,userId);
            throw new BusinessFailure(401,"Invalid email or password");
        }
        db.update("UPDATE USERS SET failedAttempts=0,lockedUntil=NULL WHERE userId=?",userId);
        if (input.language() != null && id(user,"languageSet") == 0) {
            // Browser preference is accepted only from the supported language list.
            if (List.of("en","zh-CN","zh-TW").contains(input.language())) {
                db.update("UPDATE USERS SET language=?,languageSet=1 WHERE userId=?",input.language(),userId);
            }
        }
        String token = PasswordCodec.randomToken();
        db.update("INSERT INTO APP_SESSION(tokenHash,userId,expiresAt) VALUES(?,?,?)",
                PasswordCodec.digest(token),userId,Timestamp.valueOf(LocalDateTime.now().plusHours(8)));
        return Map.of("token",token,"user",profile(userId));
    }

    public LoginIdentity identify(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new BusinessFailure(401,"Login required");
        }
        var rows = db.list("""
                SELECT u.userId,u.role,u.email,c.customerId,s.staffId FROM APP_SESSION a
                JOIN USERS u ON u.userId=a.userId
                LEFT JOIN CUSTOMER c ON c.userId=u.userId LEFT JOIN STAFF s ON s.userId=u.userId
                WHERE a.tokenHash=? AND a.expiresAt>CURRENT_TIMESTAMP
                """,PasswordCodec.digest(authorization.substring(7)));
        if (rows.isEmpty()) {
            throw new BusinessFailure(401,"Session expired");
        }
        var row = rows.getFirst();
        return new LoginIdentity(id(row,"userId"),id(row,"customerId"),id(row,"staffId"),text(row,"role"),text(row,"email"));
    }

    public Map<String,Object> profile(long userId) {
        return db.one("""
                SELECT u.userId,u.email,u.name,u.phone,u.language,u.role,c.studentId,s.staffNumber
                FROM USERS u LEFT JOIN CUSTOMER c ON c.userId=u.userId
                LEFT JOIN STAFF s ON s.userId=u.userId WHERE u.userId=?
                """,userId);
    }

    @Transactional
    public Map<String,Object> saveProfile(LoginIdentity who, Profile input) {
        db.update("UPDATE USERS SET name=?,phone=?,language=?,languageSet=1 WHERE userId=?",input.name(),input.phone(),input.language(),who.userId());
        return profile(who.userId());
    }

    @Transactional
    public void password(LoginIdentity who, Password input) {
        var user = db.one("SELECT password FROM USERS WHERE userId=? FOR UPDATE",who.userId());
        require(PasswordCodec.matches(input.oldPassword(),text(user,"password")),"Old password is incorrect");
        db.update("UPDATE USERS SET password=? WHERE userId=?",PasswordCodec.encode(input.newPassword()),who.userId());
        db.update("DELETE FROM APP_SESSION WHERE userId=?",who.userId());
    }

    public void logout(String authorization) {
        db.update("DELETE FROM APP_SESSION WHERE tokenHash=?",PasswordCodec.digest(authorization.substring(7)));
    }

    @Transactional
    public Map<String,Object> addStaff(LoginIdentity who, StaffAccount input) {
        who.roles("ADMIN");
        long user = db.insert("INSERT INTO USERS(email,name,password,role) VALUES(?,?,?,'STAFF')","USERID",
                normalize(input.email()),input.name(),PasswordCodec.encode(input.password()));
        db.update("INSERT INTO STAFF(staffNumber,userId) VALUES(?,?)",input.staffNumber(),user);
        return profile(user);
    }

    public static LocalDateTime time(Map<String,Object> row,String field) {
        Object result = value(row,field);
        if (result == null) return null;
        if (result instanceof Timestamp timestamp) return timestamp.toLocalDateTime();
        if (result instanceof LocalDateTime dateTime) return dateTime;
        throw new IllegalStateException("Unsupported timestamp type");
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
