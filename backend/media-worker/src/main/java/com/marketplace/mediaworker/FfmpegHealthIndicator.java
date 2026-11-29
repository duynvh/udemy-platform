package com.marketplace.mediaworker;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.stereotype.Component;

/**
 * Health "ffmpeg": UP when both {@code ffmpeg -version} and {@code ffprobe -version} exit 0.
 * The worker cannot transcode without them, so a missing binary must show at start, not at the first upload.
 * Example: {@code GET :8092/actuator/health} → {@code "ffmpeg": {"status": "UP", ...}}.
 */
@Component("ffmpeg")
class FfmpegHealthIndicator implements HealthIndicator {

    private static final List<String> PROGRAMS = List.of("ffmpeg", "ffprobe");
    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    private final ProcessRunner processRunner;

    FfmpegHealthIndicator(ProcessRunner processRunner) {
        this.processRunner = processRunner;
    }

    @Override
    public Health health() {
        Health.Builder builder = Health.up();
        for (String program : PROGRAMS) {
            try {
                builder.withDetail(program, versionOf(program));
            } catch (IOException e) {
                return Health.down().withDetail("error", e.getMessage()).build();
            }
        }
        return builder.build();
    }

    private String versionOf(String program) throws IOException {
        ProcessResult result = processRunner.run(List.of(program, "-version"), TIMEOUT);
        if (result.exitCode() != 0) {
            throw new IOException(
                    program + " -version failed with exit code " + result.exitCode() + ": " + result.firstLine());
        }
        return result.firstLine();
    }
}
