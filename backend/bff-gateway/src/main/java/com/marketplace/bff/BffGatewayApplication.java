package com.marketplace.bff;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Backend for frontend: the only entry point for the browser (port 8080). Routes live in application.yml.
 * Login, session cookie, and token relay come with the bff-gateway module plan.
 */
@SpringBootApplication
public class BffGatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(BffGatewayApplication.class, args);
    }
}
