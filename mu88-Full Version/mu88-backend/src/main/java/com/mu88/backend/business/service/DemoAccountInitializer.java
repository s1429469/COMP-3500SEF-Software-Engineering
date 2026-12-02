package com.mu88.backend.business.service;

import com.mu88.backend.business.repository.BusinessRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DemoAccountInitializer implements ApplicationRunner {
    private final BusinessRepository db;
    private final String password;

    public DemoAccountInitializer(BusinessRepository db,@Value("${MU88_DEMO_PASSWORD:}") String password) {
        this.db=db;this.password=password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if(password.isEmpty()) return;
        BusinessFailure.require(password.length()>=12,"Demo password must contain at least 12 characters");
        for(String email:new String[]{"student.demo@example.test","staff.demo@example.test","admin.demo@example.test"}) {
            db.update("UPDATE USERS SET password=? WHERE email=? AND password='!DEMO_LOGIN_DISABLED!'",
                    PasswordCodec.encode(password),email);
        }
        // Only unusable seed markers are changed. Existing usable passwords are never reset.
    }
}
