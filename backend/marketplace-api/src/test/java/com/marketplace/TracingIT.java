package com.marketplace;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import io.micrometer.tracing.Span;
import io.micrometer.tracing.Tracer;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.client.RestClient;

/** Requests create spans with W3C trace context, and JSON log lines carry the trace id (architecture §11, T11). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({TestcontainersConfiguration.class, RecordingSpanExporter.class})
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class TracingIT {

    private static final Logger log = LoggerFactory.getLogger(TracingIT.class);
    private static final String CALLER_TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";
    // The batch span processor exports every few seconds, not at once.
    private static final Duration EXPORT_TIMEOUT = Duration.ofSeconds(15);

    @LocalServerPort
    private int serverPort;

    @Autowired
    private RecordingSpanExporter spanExporter;

    @Autowired
    private Tracer tracer;

    private final RestClient restClient = RestClient.create();

    @Test
    void ping_withTraceparentHeader_exportsServerSpanInCallerTrace() {
        restClient
                .get()
                .uri("http://localhost:" + serverPort + "/api/v1/ping")
                .header("traceparent", "00-" + CALLER_TRACE_ID + "-00f067aa0ba902b7-01")
                .retrieve()
                .toBodilessEntity();

        await().atMost(EXPORT_TIMEOUT)
                .untilAsserted(() -> assertThat(spanExporter.exportedSpans())
                        .anySatisfy(span -> {
                            assertThat(span.getTraceId()).isEqualTo(CALLER_TRACE_ID);
                            assertThat(span.getName()).contains("/api/v1/ping");
                        }));
    }

    @Test
    void logLine_insideSpan_isJsonWithTraceAndSpanIds(CapturedOutput output) {
        Span span = tracer.nextSpan().name("log-correlation-check").start();
        try (Tracer.SpanInScope scope = tracer.withSpan(span)) {
            log.info("log correlation check");
        } finally {
            span.end();
        }

        assertThat(output.getOut())
                .contains("\"message\":\"log correlation check\"")
                .contains("\"trace.id\":\"" + span.context().traceId() + "\"")
                .contains("\"span.id\":\"" + span.context().spanId() + "\"");
    }
}
