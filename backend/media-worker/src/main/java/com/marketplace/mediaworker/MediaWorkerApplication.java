package com.marketplace.mediaworker;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Video transcode worker. It has no business endpoints; its HTTP port serves Actuator only.
 * Transcoding (Kafka consumer, FFmpeg HLS, RustFS) comes with the media module plan.
 */
@SpringBootApplication
public class MediaWorkerApplication {

    public static void main(String[] args) {
        SpringApplication.run(MediaWorkerApplication.class, args);
    }
}
