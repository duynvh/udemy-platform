package com.marketplace.mediaworker;

import java.io.IOException;
import java.time.Duration;
import java.util.List;

/**
 * Runs an external program (FFmpeg, ffprobe) and waits for it. An interface so tests use a fake, not real binaries.
 * Example: {@code runner.run(List.of("ffmpeg", "-version"), Duration.ofSeconds(5))}.
 */
public interface ProcessRunner {

    /** Throws IOException when the program cannot start or does not finish within the timeout. */
    ProcessResult run(List<String> command, Duration timeout) throws IOException;
}
