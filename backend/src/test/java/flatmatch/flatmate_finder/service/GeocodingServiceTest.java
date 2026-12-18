package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.GeocodeResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.RequestMatcher;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.net.SocketTimeoutException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class GeocodingServiceTest {

    private static final String PUNE_JSON = """
            [
              {
                "name": "Pune",
                "display_name": "Pune, Maharashtra, India",
                "lat": "18.5204",
                "lon": "73.8567",
                "type": "city"
              }
            ]
            """;

    private static final String MUMBAI_JSON = """
            [
              {
                "name": "Mumbai",
                "display_name": "Mumbai, Maharashtra, India",
                "lat": "19.0760",
                "lon": "72.8777",
                "type": "city"
              }
            ]
            """;

    @Test
    void sendsIdentifyingUserAgentAndParsesResults() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(nominatimRequest("Pune"))
                .andExpect(request -> {
                    String uri = request.getURI().toString();
                    assertTrue(uri.startsWith(GeocodingService.NOMINATIM_BASE_URL + "/search?"));
                    assertTrue(uri.contains("format=jsonv2"));
                    assertTrue(uri.contains("q=Pune"));
                    assertTrue(uri.contains("limit=" + GeocodingService.RESULT_LIMIT));
                    assertTrue(uri.contains("addressdetails=0"));

                    String userAgent = request.getHeaders().getFirst(HttpHeaders.USER_AGENT);
                    assertNotNull(userAgent);
                    assertTrue(userAgent.contains("FlatmateFinder"));
                    assertTrue(userAgent.contains("@"), "User-Agent must contain contact details");
                })
                .andRespond(withSuccess(PUNE_JSON, MediaType.APPLICATION_JSON));

        GeocodingService service = service(builder, new MutableClock(), Duration.ofSeconds(1), Duration.ofHours(1), 10);
        List<GeocodeResponse> results = service.search("  Pune  ");

        assertEquals(1, results.size());
        assertEquals("Pune", results.get(0).name());
        assertEquals("Pune, Maharashtra, India", results.get(0).displayName());
        assertEquals(18.5204, results.get(0).lat());
        assertEquals(73.8567, results.get(0).lng());
        server.verify();
    }

    @Test
    void cacheHitReturnsSameResultWithoutCallingUpstream() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(nominatimRequest("Pune"))
                .andRespond(withSuccess(PUNE_JSON, MediaType.APPLICATION_JSON));

        GeocodingService service = service(builder, new MutableClock(), Duration.ofSeconds(1), Duration.ofHours(1), 10);
        List<GeocodeResponse> first = service.search("Pune");
        List<GeocodeResponse> second = service.search("  pune  ");

        assertEquals(first, second);
        server.verify();
    }

    @Test
    void cacheIsBoundedAndEvictsOldestEntry() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(nominatimRequest("Pune"))
                .andRespond(withSuccess(PUNE_JSON, MediaType.APPLICATION_JSON));
        server.expect(nominatimRequest("Mumbai"))
                .andRespond(withSuccess(MUMBAI_JSON, MediaType.APPLICATION_JSON));
        server.expect(nominatimRequest("Pune"))
                .andRespond(withSuccess(PUNE_JSON, MediaType.APPLICATION_JSON));

        GeocodingService service = service(builder, new MutableClock(), Duration.ZERO, Duration.ofHours(1), 1);
        assertEquals("Pune", service.search("Pune").get(0).name());
        assertEquals("Mumbai", service.search("Mumbai").get(0).name());
        assertEquals("Pune", service.search("Pune").get(0).name());
        server.verify();
    }

    @Test
    void rateLimitRejectsBurstsAndAllowsAgainAfterOneSecond() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        MutableClock clock = new MutableClock();
        server.expect(nominatimRequest("Pune"))
                .andRespond(withSuccess(PUNE_JSON, MediaType.APPLICATION_JSON));
        server.expect(nominatimRequest("Mumbai"))
                .andRespond(withSuccess(MUMBAI_JSON, MediaType.APPLICATION_JSON));

        GeocodingService service = service(builder, clock, Duration.ofSeconds(1), Duration.ofHours(1), 10);
        assertEquals("Pune", service.search("Pune").get(0).name());

        ResponseStatusException immediate = assertThrows(
                ResponseStatusException.class,
                () -> service.search("Mumbai"));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, immediate.getStatusCode());

        clock.advance(Duration.ofMillis(999));
        ResponseStatusException almost = assertThrows(
                ResponseStatusException.class,
                () -> service.search("Mumbai"));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, almost.getStatusCode());

        clock.advance(Duration.ofMillis(1));
        assertEquals("Mumbai", service.search("Mumbai").get(0).name());
        server.verify();
    }

    @Test
    void rejectsMissingBlankShortLongAndControlCharacterQueries() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeocodingService service = service(builder, new MutableClock(), Duration.ZERO, Duration.ofHours(1), 10);

        for (String invalid : List.of("", "   ", "a", "x".repeat(GeocodingService.MAX_QUERY_LENGTH + 1),
                "Pune\nMaharashtra")) {
            ResponseStatusException error = assertThrows(
                    ResponseStatusException.class,
                    () -> service.search(invalid));
            assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        }
        ResponseStatusException missing = assertThrows(
                ResponseStatusException.class,
                () -> service.search(null));
        assertEquals(HttpStatus.BAD_REQUEST, missing.getStatusCode());
        server.verify();
    }

    @Test
    void upstreamHttpFailureAndTimeoutReturnClearGatewayErrors() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(nominatimRequest("Pune"))
                .andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR));
        server.expect(nominatimRequest("Mumbai"))
                .andRespond(withException(new SocketTimeoutException("read timed out")));

        GeocodingService service = service(builder, new MutableClock(), Duration.ZERO, Duration.ofHours(1), 10);

        ResponseStatusException upstream = assertThrows(
                ResponseStatusException.class,
                () -> service.search("Pune"));
        assertEquals(HttpStatus.BAD_GATEWAY, upstream.getStatusCode());

        ResponseStatusException timeout = assertThrows(
                ResponseStatusException.class,
                () -> service.search("Mumbai"));
        assertEquals(HttpStatus.GATEWAY_TIMEOUT, timeout.getStatusCode());
        server.verify();
    }

    private static GeocodingService service(RestClient.Builder builder, Clock clock,
                                            Duration minInterval, Duration cacheTtl, int maxEntries) {
        RestClient restClient = builder
                .baseUrl(GeocodingService.NOMINATIM_BASE_URL)
                .build();
        return new GeocodingService(restClient, clock, minInterval, cacheTtl, maxEntries);
    }

    private static RequestMatcher nominatimRequest(String query) {
        return request -> {
            String uri = request.getURI().toString();
            assertTrue(uri.contains("format=jsonv2"));
            assertTrue(uri.contains("q=" + query),
                    "Expected query parameter q=" + query + " in " + uri);
            assertTrue(uri.contains("limit=" + GeocodingService.RESULT_LIMIT));
        };
    }

    private static final class MutableClock extends Clock {

        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
