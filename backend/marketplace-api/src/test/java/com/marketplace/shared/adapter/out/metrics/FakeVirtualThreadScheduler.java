package com.marketplace.shared.adapter.out.metrics;

import java.lang.management.ManagementFactory;
import javax.management.ObjectName;
import jdk.management.VirtualThreadSchedulerMXBean;

/** Fake JDK scheduler bean: tests set the mounted and queued counts by hand. */
class FakeVirtualThreadScheduler implements VirtualThreadSchedulerMXBean {

    int mountedCount;
    int queuedCount;

    @Override
    public int getMountedVirtualThreadCount() {
        return mountedCount;
    }

    @Override
    public long getQueuedVirtualThreadCount() {
        return queuedCount;
    }

    @Override
    public int getParallelism() {
        return 1;
    }

    @Override
    public void setParallelism(int size) {
        throw new UnsupportedOperationException("fake scheduler: parallelism is fixed, got " + size);
    }

    @Override
    public int getPoolSize() {
        return 1;
    }

    @Override
    public ObjectName getObjectName() {
        return ManagementFactory.getPlatformMXBean(VirtualThreadSchedulerMXBean.class)
                .getObjectName();
    }
}
