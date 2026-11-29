package com.marketplace.mediaworker;

/** Exit code and combined stdout/stderr of a finished process. */
public record ProcessResult(int exitCode, String output) {

    /** First output line, for health details; empty when there is no output. */
    public String firstLine() {
        return output.lines().findFirst().orElse("");
    }
}
