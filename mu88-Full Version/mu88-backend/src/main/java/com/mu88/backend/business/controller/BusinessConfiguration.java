package com.mu88.backend.business.controller;

import com.mu88.backend.business.service.MaintenanceService;
import com.mu88.backend.business.service.MessageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@EnableScheduling
public class BusinessConfiguration implements WebMvcConfigurer {
    private final MaintenanceService maintenance;
    private final MessageService messages;
    private final boolean enabled;
    private final String[] origins;

    public BusinessConfiguration(MaintenanceService maintenance,MessageService messages,
            @Value("${mu88.jobs.enabled:false}") boolean enabled,
            @Value("${mu88.cors.origins:http://127.0.0.1:8080,http://localhost:8080}") String[] origins) {
        this.maintenance=maintenance; this.messages=messages; this.enabled=enabled;this.origins=origins;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**").allowedOrigins(origins)
                .allowedMethods("GET","POST","PUT","DELETE","OPTIONS")
                .allowedHeaders("Authorization","Content-Type").maxAge(600);
    }

    @Scheduled(fixedDelay=30000,initialDelay=30000)
    public void jobs() {
        if(enabled) {
            try {
                maintenance.tick();
                messages.dispatch();
            } catch (org.springframework.dao.DataAccessException e) {
                org.slf4j.LoggerFactory.getLogger(getClass()).warn("Business jobs unavailable; check database migration and connectivity");
            }
        }
    }
}
