package com.marketplace.shared.adapter.out.metrics;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.binder.MeterBinder;
import jdk.management.VirtualThreadSchedulerMXBean;

/**
 * Live virtual threads, read from the JDK scheduler bean (JDK 24+), for the "Service overview" dashboard.
 * Same meter name and tags as Micrometer 1.17's JvmThreadMetrics; delete this class when Spring Boot
 * manages Micrometer 1.17 or later (T12 decision: Boot 4.0.10 ships Micrometer 1.16.9 without it).
 * Example: {@code new VirtualThreadSchedulerMetrics(scheduler).bindTo(registry)}.
 */
public class VirtualThreadSchedulerMetrics implements MeterBinder {

    private static final String METER_NAME = "jvm.threads.virtual.live";
    private static final String STATUS_TAG = "scheduling.status";

    private final VirtualThreadSchedulerMXBean scheduler;

    public VirtualThreadSchedulerMetrics(VirtualThreadSchedulerMXBean scheduler) {
        this.scheduler = scheduler;
    }

    @Override
    public void bindTo(MeterRegistry registry) {
        Gauge.builder(METER_NAME, scheduler, VirtualThreadSchedulerMXBean::getMountedVirtualThreadCount)
                .tag(STATUS_TAG, "mounted")
                .description("Approximate number of unfinished virtual threads mounted on a platform thread")
                .register(registry);
        Gauge.builder(METER_NAME, scheduler, VirtualThreadSchedulerMXBean::getQueuedVirtualThreadCount)
                .tag(STATUS_TAG, "queued")
                .description("Approximate number of unfinished virtual threads waiting to be scheduled")
                .register(registry);
    }
}
