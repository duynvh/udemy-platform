# Media worker image: Java 25 + FFmpeg, non-root (T21; user decision: Dockerfile, not Jib, because no trusted
# base image has both Java 25 and FFmpeg). Build the jar first, then the image, from backend/media-worker:
#   ../mvnw -DskipTests package   (in backend/: ./mvnw -pl media-worker -DskipTests package)
#   podman build -t marketplace/media-worker:dev .
# Base pinned by digest; update tag and digest together.
ARG BASE_IMAGE=docker.io/library/eclipse-temurin:25-jre-noble@sha256:334f294a3edd3fc7c2a7b12ed0f4b3f43c2e9bd39de2867996b4ae6a652721bf

# ---- Stage 1: split the Spring Boot jar into layers (dependencies change less often than the code) ----
FROM ${BASE_IMAGE} AS layers
WORKDIR /build
COPY target/media-worker-*.jar app.jar
RUN java -Djarmode=tools -jar app.jar extract --layers --launcher --destination extracted

# ---- Stage 2: runtime ----
FROM ${BASE_IMAGE}
# FFmpeg from Ubuntu (security updates through the base image and apt). No recommends: no X11 or docs.
RUN apt-get update \
    && apt-get install --yes --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --uid 10001 --user-group --no-create-home --shell /usr/sbin/nologin worker

WORKDIR /app
COPY --from=layers /build/extracted/dependencies/ ./
COPY --from=layers /build/extracted/spring-boot-loader/ ./
COPY --from=layers /build/extracted/snapshot-dependencies/ ./
COPY --from=layers /build/extracted/application/ ./

USER 10001:10001
# Actuator only (health with the ffmpeg indicator, prometheus); the worker has no business endpoints.
EXPOSE 8092
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
