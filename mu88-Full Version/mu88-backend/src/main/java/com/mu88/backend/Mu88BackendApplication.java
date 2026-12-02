package com.mu88.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class Mu88BackendApplication {

    public static void main(String[] args) {
        java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone(
                System.getenv().getOrDefault("MU88_TIME_ZONE", "Asia/Hong_Kong")));
        SpringApplication.run(Mu88BackendApplication.class, args);
    }
}
