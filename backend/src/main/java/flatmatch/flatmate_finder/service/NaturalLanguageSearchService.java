package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.config.AiSearchProperties;
import flatmatch.flatmate_finder.dto.ExtractedSearchFilters;
import flatmatch.flatmate_finder.dto.ListingResponse;
import flatmatch.flatmate_finder.dto.ListingSearchCriteria;
import flatmatch.flatmate_finder.dto.NaturalSearchRequest;
import flatmatch.flatmate_finder.dto.NaturalSearchResponse;
import flatmatch.flatmate_finder.dto.PageResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Orchestrates natural-language search:
 * validate input -> rate limit -> LLM JSON extraction -> strict schema validation -> existing ListingService.search.
 */
@Service
public class NaturalLanguageSearchService {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "newest", "createdAt",
            "rent", "rentPerPerson",
            "available", "availableFrom");

    private final AiSearchProperties properties;
    private final LlmFilterExtractor extractor;
    private final NaturalSearchFilterValidator validator;
    private final ListingService listingService;
    private final AiRateLimiter rateLimiter;

    @Autowired
    public NaturalLanguageSearchService(
            AiSearchProperties properties,
            LlmFilterExtractor extractor,
            NaturalSearchFilterValidator validator,
            ListingService listingService) {
        this(
                properties,
                extractor,
                validator,
                listingService,
                new AiRateLimiter(properties.getRateLimitPerMinute(), Duration.ofMinutes(1), Clock.systemUTC()));
    }

    NaturalLanguageSearchService(
            AiSearchProperties properties,
            LlmFilterExtractor extractor,
            NaturalSearchFilterValidator validator,
            ListingService listingService,
            AiRateLimiter rateLimiter) {
        this.properties = properties;
        this.extractor = extractor;
        this.validator = validator;
        this.listingService = listingService;
        this.rateLimiter = rateLimiter;
    }

    public NaturalSearchResponse search(NaturalSearchRequest request, String userEmail, String clientKey) {
        String rawQuery = request != null ? request.getQuery() : null;
        String sanitized = validator.sanitizeUserQuery(rawQuery, Math.max(20, properties.getMaxQueryLength()));

        long retryAfter = rateLimiter.tryAcquire(clientKey);
        if (retryAfter > 0) {
            throw new RateLimitExceededException(
                    "Too many AI searches right now. Please wait " + retryAfter + " second(s) or use manual filters.",
                    retryAfter);
        }

        String rawJson = extractor.extractJson(sanitized);
        ExtractedSearchFilters filters = validator.parseAndValidate(rawJson);
        boolean broadQuery = !filters.hasAnySearchFilter();
        List<String> ignored = filters.getUnsupportedPreferences() != null
                ? filters.getUnsupportedPreferences()
                : List.of();

        PageResponse<ListingResponse> results = null;
        if (!Boolean.TRUE.equals(request.getPreviewOnly())) {
            ListingSearchCriteria criteria = filters.toListingCriteria();
            int safePage = request.getPage() != null ? Math.max(0, request.getPage()) : 0;
            int safeSize = request.getSize() != null ? Math.min(Math.max(1, request.getSize()), 50) : 9;
            String sort = request.getSort() != null ? request.getSort() : "newest";
            String direction = request.getDirection() != null ? request.getDirection() : "desc";
            String sortField = SORT_FIELDS.getOrDefault(sort, "createdAt");
            Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
            PageRequest pageable = PageRequest.of(safePage, safeSize, Sort.by(dir, sortField).and(Sort.by("id")));

            results = listingService.search(criteria, userEmail, pageable, sort, direction);
        }

        String message = buildMessage(filters, broadQuery, ignored, results);
        return NaturalSearchResponse.builder()
                .query(sanitized)
                .searchType(filters.getSearchType().name())
                .extractedFilters(filters)
                .results(results)
                .broadQuery(broadQuery)
                .ambiguous(filters.isAmbiguous())
                .fallbackToManual(false)
                .ignoredPreferences(ignored)
                .message(message)
                .build();
    }

    private static String buildMessage(ExtractedSearchFilters filters, boolean broadQuery,
                                       List<String> ignored, PageResponse<ListingResponse> results) {
        if (filters.isAmbiguous() && broadQuery) {
            return "Your query was quite broad. Showing available rooms — try adding a city, budget, or room type, or refine with manual filters.";
        }
        if (broadQuery) {
            return "No specific filters detected — showing broad results. You can narrow them down with the manual filters.";
        }
        if (results != null && results.getTotalElements() == 0) {
            return "No rooms matched those extracted filters. Try widening your budget or removing a filter chip.";
        }
        if (!ignored.isEmpty()) {
            return "Some preferences aren't supported as filters yet (" + String.join(", ", ignored) + "), so they were skipped.";
        }
        return null;
    }

    public static class RateLimitExceededException extends RuntimeException {
        private final long retryAfterSeconds;

        public RateLimitExceededException(String message, long retryAfterSeconds) {
            super(message);
            this.retryAfterSeconds = retryAfterSeconds;
        }

        public long getRetryAfterSeconds() {
            return retryAfterSeconds;
        }
    }
}
