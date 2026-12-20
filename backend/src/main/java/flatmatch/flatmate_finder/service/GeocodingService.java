package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.GeocodeResponse;
import flatmatch.flatmate_finder.dto.ReverseGeocodeResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.net.SocketTimeoutException;
import java.net.http.HttpClient;
import java.net.http.HttpTimeoutException;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeoutException;

/**
 * Small authenticated proxy for OpenStreetMap Nominatim search.
 *
 * Nominatim's usage policy requires a descriptive User-Agent and at most one
 * request per second. Successful responses are cached in a bounded cache so
 * repeated searches do not spend that budget.
 */
@Service
public class GeocodingService {

    static final String NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org";
    static final String USER_AGENT =
            "FlatmateFinder/1.0 (flatmate-finder; contact: support@flatmatefinder.app)";

    static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(3);
    static final Duration READ_TIMEOUT = Duration.ofSeconds(5);
    static final Duration MIN_UPSTREAM_INTERVAL = Duration.ofSeconds(1);
    static final Duration CACHE_TTL = Duration.ofHours(24);
    static final int MAX_CACHE_ENTRIES = 256;
    static final int MIN_QUERY_LENGTH = 2;
    static final int MAX_QUERY_LENGTH = 200;
    static final int RESULT_LIMIT = 5;

    private final RestClient restClient;
    private final Clock clock;
    private final Duration minUpstreamInterval;
    private final Duration cacheTtl;
    private final int maxCacheEntries;

    private final Map<String, CacheEntry> cache = new LinkedHashMap<>(16, 0.75f, true);
    private final Object cacheLock = new Object();
    private long lastUpstreamRequestMillis = Long.MIN_VALUE;

    @Autowired
    public GeocodingService() {
        this(defaultRestClient(), Clock.systemUTC(), MIN_UPSTREAM_INTERVAL, CACHE_TTL, MAX_CACHE_ENTRIES);
    }

    GeocodingService(RestClient restClient, Clock clock,
                     Duration minUpstreamInterval, Duration cacheTtl, int maxCacheEntries) {
        if (maxCacheEntries < 1) {
            throw new IllegalArgumentException("maxCacheEntries must be positive");
        }
        this.restClient = restClient;
        this.clock = clock;
        this.minUpstreamInterval = minUpstreamInterval;
        this.cacheTtl = cacheTtl;
        this.maxCacheEntries = maxCacheEntries;
    }

    public List<GeocodeResponse> search(String rawQuery) {
        String query = validateAndNormalize(rawQuery);
        String cacheKey = "search:" + query.toLowerCase(Locale.ROOT);

        List<GeocodeResponse> cached = getCached(cacheKey, List.class);
        if (cached != null) {
            return cached;
        }

        acquireUpstreamSlot();
        List<GeocodeResponse> results = fetchFromNominatim(query);
        putCached(cacheKey, results);
        return results;
    }

    public ReverseGeocodeResponse reverse(Double rawLat, Double rawLng) {
        double[] coordinates = validateCoordinates(rawLat, rawLng);
        double lat = coordinates[0];
        double lng = coordinates[1];
        String cacheKey = "reverse:" + formatCoordinate(lat) + "," + formatCoordinate(lng);

        ReverseGeocodeResponse cached = getCached(cacheKey, ReverseGeocodeResponse.class);
        if (cached != null) {
            return cached;
        }

        acquireUpstreamSlot();
        ReverseGeocodeResponse result = fetchReverseFromNominatim(lat, lng);
        putCached(cacheKey, result);
        return result;
    }

    private List<GeocodeResponse> fetchFromNominatim(String query) {
        List<Map<String, Object>> body;
        try {
            body = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/search")
                            .queryParam("format", "jsonv2")
                            .queryParam("q", query)
                            .queryParam("limit", RESULT_LIMIT)
                            .queryParam("addressdetails", 0)
                            .build())
                    .header(HttpHeaders.USER_AGENT, USER_AGENT)
                    .accept(MediaType.APPLICATION_JSON)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {
                    });
        } catch (RestClientResponseException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Geocoding service returned HTTP " + ex.getStatusCode().value(),
                    ex);
        } catch (RestClientException ex) {
            if (isTimeout(ex)) {
                throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT,
                        "Geocoding service timed out", ex);
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Geocoding service is unavailable", ex);
        }

        if (body == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Geocoding service returned an empty response");
        }

        try {
            List<GeocodeResponse> results = new ArrayList<>();
            for (Map<String, Object> item : body) {
                if (item == null) {
                    continue;
                }
                Double lat = parseCoordinate(item.get("lat"));
                Double lng = parseCoordinate(item.get("lon"));
                if (lat == null || lng == null
                        || lat < -90.0 || lat > 90.0
                        || lng < -180.0 || lng > 180.0) {
                    continue;
                }
                String name = stringValue(item.get("name"));
                String displayName = stringValue(item.get("display_name"));
                if ((name == null || name.isBlank())
                        && (displayName == null || displayName.isBlank())) {
                    continue;
                }
                results.add(new GeocodeResponse(name, displayName, lat, lng));
                if (results.size() >= RESULT_LIMIT) {
                    break;
                }
            }
            return List.copyOf(results);
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Geocoding service returned an invalid response", ex);
        }
    }

    private ReverseGeocodeResponse fetchReverseFromNominatim(double lat, double lng) {
        Map<String, Object> body;
        String latValue = formatCoordinate(lat);
        String lngValue = formatCoordinate(lng);
        try {
            body = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/reverse")
                            .queryParam("format", "jsonv2")
                            .queryParam("lat", latValue)
                            .queryParam("lon", lngValue)
                            .queryParam("zoom", 18)
                            .queryParam("addressdetails", 0)
                            .build())
                    .header(HttpHeaders.USER_AGENT, USER_AGENT)
                    .accept(MediaType.APPLICATION_JSON)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {
                    });
        } catch (RestClientResponseException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Geocoding service returned HTTP " + ex.getStatusCode().value(),
                    ex);
        } catch (RestClientException ex) {
            if (isTimeout(ex)) {
                throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT,
                        "Geocoding service timed out", ex);
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Geocoding service is unavailable", ex);
        }

        if (body == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Geocoding service returned an empty response");
        }

        try {
            Object upstreamError = body.get("error");
            if (upstreamError != null && !String.valueOf(upstreamError).isBlank()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No address found for that location");
            }
            String displayName = stringValue(body.get("display_name"));
            if (displayName == null) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Geocoding service returned an invalid response");
            }
            return new ReverseGeocodeResponse(displayName, lat, lng);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Geocoding service returned an invalid response", ex);
        }
    }

    private void acquireUpstreamSlot() {
        long minIntervalMillis = Math.max(0L, minUpstreamInterval.toMillis());
        synchronized (this) {
            long now = clock.millis();
            if (lastUpstreamRequestMillis != Long.MIN_VALUE) {
                long elapsed = Math.max(0L, now - lastUpstreamRequestMillis);
                if (elapsed < minIntervalMillis) {
                    long retryAfterSeconds = Math.max(1L,
                            (minIntervalMillis - elapsed + 999L) / 1000L);
                    throw new ResponseStatusException(
                            HttpStatus.TOO_MANY_REQUESTS,
                            "Geocoding rate limit reached; retry in " + retryAfterSeconds + " second(s)");
                }
            }
            lastUpstreamRequestMillis = now;
        }
    }

    @SuppressWarnings("unchecked")
    private <T> T getCached(String key, Class<T> type) {
        synchronized (cacheLock) {
            CacheEntry entry = cache.get(key);
            if (entry == null) {
                return null;
            }
            if (clock.millis() >= entry.expiresAtMillis()) {
                cache.remove(key);
                return null;
            }
            Object value = entry.value();
            return type.isInstance(value) ? (T) value : null;
        }
    }

    private void putCached(String key, Object value) {
        synchronized (cacheLock) {
            cache.put(key, new CacheEntry(
                    clock.millis() + Math.max(0L, cacheTtl.toMillis()),
                    value));
            Iterator<Map.Entry<String, CacheEntry>> iterator = cache.entrySet().iterator();
            while (cache.size() > maxCacheEntries && iterator.hasNext()) {
                iterator.next();
                iterator.remove();
            }
        }
    }

    private static double[] validateCoordinates(Double rawLat, Double rawLng) {
        if (rawLat == null || rawLng == null) {
            throw badRequest("lat and lng are required");
        }
        double lat = rawLat;
        double lng = rawLng;
        if (!Double.isFinite(lat) || !Double.isFinite(lng)) {
            throw badRequest("lat and lng must be finite numbers");
        }
        if (lat < -90.0 || lat > 90.0) {
            throw badRequest("lat must be between -90 and 90");
        }
        if (lng < -180.0 || lng > 180.0) {
            throw badRequest("lng must be between -180 and 180");
        }
        return new double[] {lat, lng};
    }

    private static String formatCoordinate(double value) {
        String formatted = String.format(Locale.ROOT, "%.5f", value);
        return "-0.00000".equals(formatted) ? "0.00000" : formatted;
    }

    private static String validateAndNormalize(String rawQuery) {
        if (rawQuery == null) {
            throw badRequest("q is required");
        }
        if (rawQuery.chars().anyMatch(Character::isISOControl)) {
            throw badRequest("q contains invalid characters");
        }
        String query = rawQuery.trim().replaceAll("\\s+", " ");
        if (query.isBlank()) {
            throw badRequest("q is required");
        }
        if (query.length() < MIN_QUERY_LENGTH) {
            throw badRequest("q must be at least " + MIN_QUERY_LENGTH + " characters");
        }
        if (query.length() > MAX_QUERY_LENGTH) {
            throw badRequest("q must be at most " + MAX_QUERY_LENGTH + " characters");
        }
        return query;
    }

    private static Double parseCoordinate(Object value) {
        if (value == null) {
            return null;
        }
        try {
            double parsed = Double.parseDouble(String.valueOf(value));
            return Double.isFinite(parsed) ? parsed : null;
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static String stringValue(Object value) {
        if (value == null) {
            return null;
        }
        String text = String.valueOf(value).trim();
        return text.isEmpty() ? null : text;
    }

    private static boolean isTimeout(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof SocketTimeoutException
                    || current instanceof HttpTimeoutException
                    || current instanceof TimeoutException) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }

    private static RestClient defaultRestClient() {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(CONNECT_TIMEOUT)
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(READ_TIMEOUT);
        return RestClient.builder()
                .baseUrl(NOMINATIM_BASE_URL)
                .requestFactory(requestFactory)
                .build();
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private record CacheEntry(long expiresAtMillis, Object value) {
    }
}
