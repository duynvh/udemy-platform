package com.marketplace.bff;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.get;
import static com.github.tomakehurst.wiremock.client.WireMock.getRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.matching;
import static com.github.tomakehurst.wiremock.client.WireMock.urlEqualTo;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.wireMockConfig;
import static org.assertj.core.api.Assertions.assertThat;

import com.github.tomakehurst.wiremock.WireMockServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.web.client.RestClient;

/** The gateway relays /api/** to the backend (WireMock here), adds security headers, and passes trace context. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class GatewayRouteIT {

    // Started once, before the Spring context reads its port.
    private static final WireMockServer BACKEND = startBackend();
    private static final String PING_BODY = "{\"status\":\"ok\"}";
    private static final String W3C_TRACEPARENT = "00-[0-9a-f]{32}-[0-9a-f]{16}-0[01]";

    @LocalServerPort
    private int gatewayPort;

    private final RestClient restClient = RestClient.builder()
            .defaultStatusHandler(status -> true, (request, response) -> {})
            .build();

    private static WireMockServer startBackend() {
        WireMockServer server = new WireMockServer(wireMockConfig().dynamicPort());
        server.start();
        return server;
    }

    @DynamicPropertySource
    static void backendUrl(DynamicPropertyRegistry registry) {
        registry.add("marketplace.backend-url", BACKEND::baseUrl);
    }

    @AfterAll
    static void stopBackend() {
        BACKEND.stop();
    }

    @BeforeEach
    void stubBackend() {
        BACKEND.resetAll();
        BACKEND.stubFor(get("/api/v1/ping")
                .willReturn(aResponse()
                        .withHeader("Content-Type", "application/json")
                        .withBody(PING_BODY)));
    }

    @Test
    void ping_throughGateway_returnsBackendBody() {
        ResponseEntity<String> response = getFromGateway("/api/v1/ping");

        assertThat(response.getStatusCode().value()).isEqualTo(200);
        assertThat(response.getBody()).isEqualTo(PING_BODY);
    }

    @Test
    void ping_throughGateway_sendsTraceparentToBackend() {
        getFromGateway("/api/v1/ping");

        BACKEND.verify(
                getRequestedFor(urlEqualTo("/api/v1/ping")).withHeader("traceparent", matching(W3C_TRACEPARENT)));
    }

    @Test
    void anyResponse_hasSecurityHeaders() {
        // One relayed response and one response the gateway produces itself (no route).
        for (String path : new String[] {"/api/v1/ping", "/not-routed"}) {
            HttpHeaders headers = getFromGateway(path).getHeaders();

            assertThat(headers.get("X-Content-Type-Options")).as(path).containsExactly("nosniff");
            assertThat(headers.get("Referrer-Policy")).as(path).containsExactly("strict-origin-when-cross-origin");
            assertThat(headers.get("X-Frame-Options")).as(path).containsExactly("DENY");
        }
    }

    private ResponseEntity<String> getFromGateway(String path) {
        return restClient
                .get()
                .uri("http://localhost:" + gatewayPort + path)
                .retrieve()
                .toEntity(String.class);
    }
}
