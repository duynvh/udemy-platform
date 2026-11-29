package com.marketplace.shared.adapter.out.metrics;

import java.lang.management.ManagementFactory;
import jdk.management.VirtualThreadSchedulerMXBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Registers the virtual thread gauges; Spring Boot binds every MeterBinder bean to the meter registry. */
@Configuration(proxyBeanMethods = false)
class VirtualThreadMetricsConfiguration {

    @Bean
    VirtualThreadSchedulerMetrics virtualThreadSchedulerMetrics() {
        return new VirtualThreadSchedulerMetrics(
                ManagementFactory.getPlatformMXBean(VirtualThreadSchedulerMXBean.class));
    }
}
