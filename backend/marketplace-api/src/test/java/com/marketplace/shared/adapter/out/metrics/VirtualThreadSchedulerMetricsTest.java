package com.marketplace.shared.adapter.out.metrics;

import static org.assertj.core.api.Assertions.assertThat;

import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.Test;

class VirtualThreadSchedulerMetricsTest {

    private final FakeVirtualThreadScheduler scheduler = new FakeVirtualThreadScheduler();
    private final SimpleMeterRegistry registry = new SimpleMeterRegistry();

    @Test
    void bindTo_mountedThreads_gaugeReportsMountedCount() {
        scheduler.mountedCount = 3;

        new VirtualThreadSchedulerMetrics(scheduler).bindTo(registry);

        assertThat(registry.get("jvm.threads.virtual.live")
                        .tag("scheduling.status", "mounted")
                        .gauge()
                        .value())
                .isEqualTo(3.0);
    }

    @Test
    void bindTo_queuedThreads_gaugeReportsQueuedCount() {
        scheduler.queuedCount = 7;

        new VirtualThreadSchedulerMetrics(scheduler).bindTo(registry);

        assertThat(registry.get("jvm.threads.virtual.live")
                        .tag("scheduling.status", "queued")
                        .gauge()
                        .value())
                .isEqualTo(7.0);
    }

    @Test
    void gauge_countChangesAfterBinding_reportsCurrentValue() {
        new VirtualThreadSchedulerMetrics(scheduler).bindTo(registry);

        scheduler.mountedCount = 5;

        assertThat(registry.get("jvm.threads.virtual.live")
                        .tag("scheduling.status", "mounted")
                        .gauge()
                        .value())
                .isEqualTo(5.0);
    }
}
