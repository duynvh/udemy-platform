package com.marketplace.mediaworker;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Runs real processes: the JVM that runs this test is a binary that always exists. */
class SystemProcessRunnerTest {

    private static final String JAVA = ProcessHandle.current().info().command().orElseThrow();
    private static final Duration TIMEOUT = Duration.ofSeconds(10);

    private final SystemProcessRunner runner = new SystemProcessRunner();

    @Test
    void run_existingBinary_returnsExitCodeAndOutput() throws IOException {
        ProcessResult result = runner.run(List.of(JAVA, "-version"), TIMEOUT);

        assertThat(result.exitCode()).isZero();
        assertThat(result.output()).contains("version");
    }

    @Test
    void run_missingBinary_throwsIOException() {
        assertThatThrownBy(() -> runner.run(List.of("no-such-binary-t14"), TIMEOUT))
                .isInstanceOf(IOException.class);
    }

    @Test
    void run_processExceedsTimeout_throwsIOExceptionWithCommand() {
        List<String> sleeper =
                List.of(JAVA, "-cp", System.getProperty("java.class.path"), SleepingProgram.class.getName());

        assertThatThrownBy(() -> runner.run(sleeper, Duration.ofSeconds(1)))
                .isInstanceOf(IOException.class)
                .hasMessageContaining("timed out")
                .hasMessageContaining(SleepingProgram.class.getName());
    }

    /** Child process for the timeout test: sleeps longer than the runner waits. */
    static final class SleepingProgram {
        public static void main(String[] args) throws InterruptedException {
            Thread.sleep(Duration.ofSeconds(30));
        }
    }
}
