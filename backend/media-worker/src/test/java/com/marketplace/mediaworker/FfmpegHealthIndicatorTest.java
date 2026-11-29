package com.marketplace.mediaworker;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.Status;

class FfmpegHealthIndicatorTest {

    private final FakeProcessRunner processRunner = new FakeProcessRunner();
    private final FfmpegHealthIndicator indicator = new FfmpegHealthIndicator(processRunner);

    @Test
    void health_ffmpegAndFfprobeAvailable_reportsUpWithVersions() {
        processRunner.willReturn("ffmpeg", 0, "ffmpeg version 8.0 Copyright (c)\nbuilt with gcc");
        processRunner.willReturn("ffprobe", 0, "ffprobe version 8.0 Copyright (c)\nbuilt with gcc");

        Health health = indicator.health();

        assertThat(health.getStatus()).isEqualTo(Status.UP);
        assertThat(health.getDetails())
                .containsEntry("ffmpeg", "ffmpeg version 8.0 Copyright (c)")
                .containsEntry("ffprobe", "ffprobe version 8.0 Copyright (c)");
    }

    @Test
    void health_ffmpegMissing_reportsDown() {
        processRunner.willReturn("ffprobe", 0, "ffprobe version 8.0");

        Health health = indicator.health();

        assertThat(health.getStatus()).isEqualTo(Status.DOWN);
        assertThat(health.getDetails().get("error").toString())
                .contains("ffmpeg")
                .contains("not found");
    }

    @Test
    void health_ffprobeMissing_reportsDown() {
        processRunner.willReturn("ffmpeg", 0, "ffmpeg version 8.0");

        Health health = indicator.health();

        assertThat(health.getStatus()).isEqualTo(Status.DOWN);
        assertThat(health.getDetails().get("error").toString()).contains("ffprobe");
    }

    @Test
    void health_ffmpegExitsNonZero_reportsDownWithExitCode() {
        processRunner.willReturn("ffmpeg", 1, "error while loading shared libraries");
        processRunner.willReturn("ffprobe", 0, "ffprobe version 8.0");

        Health health = indicator.health();

        assertThat(health.getStatus()).isEqualTo(Status.DOWN);
        assertThat(health.getDetails().get("error").toString())
                .contains("ffmpeg")
                .contains("exit code 1");
    }
}
