package com.marketplace.mediaworker;

import java.io.IOException;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Fake process runner: each program name returns a preset result, or fails like a missing binary. */
class FakeProcessRunner implements ProcessRunner {

    private final Map<String, ProcessResult> results = new HashMap<>();

    void willReturn(String program, int exitCode, String output) {
        results.put(program, new ProcessResult(exitCode, output));
    }

    @Override
    public ProcessResult run(List<String> command, Duration timeout) throws IOException {
        ProcessResult result = results.get(command.getFirst());
        if (result == null) {
            throw new IOException("Cannot run program \"" + command.getFirst() + "\": not found");
        }
        return result;
    }
}
