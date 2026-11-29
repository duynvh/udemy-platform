package com.marketplace;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalManagementPort;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.client.RestClient;

/**
 * The OpenAPI document is served on the management port only, and `./mvnw verify` exports it to
 * target/openapi.json for the frontend client generator (Orval, `npm run api:generate`).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class OpenApiDocumentIT {

    // Failsafe runs with the module folder as working directory: backend/marketplace-api/target/openapi.json.
    private static final Path EXPORT_FILE = Path.of("target", "openapi.json");

    @LocalServerPort
    private int serverPort;

    @LocalManagementPort
    private int managementPort;

    private final RestClient restClient = RestClient.create();

    @Test
    void openApiDocument_managementPort_describesPingAndIsExported() throws IOException {
        String document = restClient
                .get()
                .uri("http://localhost:" + managementPort + "/actuator/openapi")
                .retrieve()
                .body(String.class);

        assertThat(document)
                .contains("\"openapi\":\"3.")
                .contains("/api/v1/ping")
                .contains("\"getPing\"");
        Files.writeString(EXPORT_FILE, document);
    }

    @Test
    void openApiDocument_apiPort_isNotExposed() {
        for (String path : new String[] {"/v3/api-docs", "/actuator/openapi"}) {
            int status = restClient
                    .get()
                    .uri("http://localhost:" + serverPort + path)
                    .exchange((request, response) -> response.getStatusCode().value());

            assertThat(status).as(path).isEqualTo(404);
        }
    }
}
