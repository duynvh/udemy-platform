package com.marketplace;

import io.opentelemetry.sdk.common.CompletableResultCode;
import io.opentelemetry.sdk.trace.data.SpanData;
import io.opentelemetry.sdk.trace.export.SpanExporter;
import java.util.Collection;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.boot.test.context.TestComponent;

/**
 * Fake OTLP target: keeps exported spans in memory, so tests can check them without Alloy or Tempo.
 * Spring Boot adds every {@link SpanExporter} bean to the tracer, next to the OTLP exporter.
 * Example: {@code @Import(RecordingSpanExporter.class)}, then {@code exporter.exportedSpans()}.
 */
@TestComponent
public class RecordingSpanExporter implements SpanExporter {

    private final List<SpanData> spans = new CopyOnWriteArrayList<>();

    @Override
    public CompletableResultCode export(Collection<SpanData> batch) {
        spans.addAll(batch);
        return CompletableResultCode.ofSuccess();
    }

    @Override
    public CompletableResultCode flush() {
        return CompletableResultCode.ofSuccess();
    }

    @Override
    public CompletableResultCode shutdown() {
        return CompletableResultCode.ofSuccess();
    }

    public List<SpanData> exportedSpans() {
        return List.copyOf(spans);
    }
}
