package flatmatch.flatmate_finder.controller;

import flatmatch.flatmate_finder.dto.NaturalSearchRequest;
import flatmatch.flatmate_finder.dto.NaturalSearchResponse;
import flatmatch.flatmate_finder.service.LlmFilterExtractor.LlmTimeoutException;
import flatmatch.flatmate_finder.service.LlmFilterExtractor.LlmUnavailableException;
import flatmatch.flatmate_finder.service.NaturalLanguageSearchService;
import flatmatch.flatmate_finder.service.NaturalLanguageSearchService.RateLimitExceededException;
import flatmatch.flatmate_finder.service.NaturalSearchFilterValidator.FilterValidationException;
import flatmatch.flatmate_finder.service.NaturalSearchFilterValidator.InvalidQueryException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class NaturalSearchController {

    private final NaturalLanguageSearchService naturalLanguageSearchService;

    @PostMapping("/natural")
    public ResponseEntity<NaturalSearchResponse> search(
            @Valid @RequestBody NaturalSearchRequest request,
            Authentication auth,
            HttpServletRequest servletRequest) {
        String userEmail = auth != null ? auth.getName() : null;
        String clientKey = userEmail != null ? "user:" + userEmail.toLowerCase() : "ip:" + resolveClientIp(servletRequest);
        return ResponseEntity.ok(naturalLanguageSearchService.search(request, userEmail, clientKey));
    }

    @ExceptionHandler(InvalidQueryException.class)
    public ResponseEntity<Map<String, Object>> handleInvalidQuery(InvalidQueryException ex) {
        return errorBody(HttpStatus.BAD_REQUEST, "INVALID_QUERY", ex.getMessage(), true);
    }

    @ExceptionHandler(FilterValidationException.class)
    public ResponseEntity<Map<String, Object>> handleFilterValidation(FilterValidationException ex) {
        return errorBody(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_EXTRACTED_FILTERS",
                "Could not reliably understand filters from that query. Please rephrase or use manual filters.", true);
    }

    @ExceptionHandler(LlmTimeoutException.class)
    public ResponseEntity<Map<String, Object>> handleTimeout(LlmTimeoutException ex) {
        return errorBody(HttpStatus.GATEWAY_TIMEOUT, "AI_TIMEOUT", ex.getMessage(), true);
    }

    @ExceptionHandler(LlmUnavailableException.class)
    public ResponseEntity<Map<String, Object>> handleUnavailable(LlmUnavailableException ex) {
        return errorBody(HttpStatus.SERVICE_UNAVAILABLE, "AI_UNAVAILABLE", ex.getMessage(), true);
    }

    @ExceptionHandler(RateLimitExceededException.class)
    public ResponseEntity<Map<String, Object>> handleRateLimit(RateLimitExceededException ex) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(ex.getRetryAfterSeconds()))
                .body(Map.of(
                        "code", "RATE_LIMITED",
                        "message", ex.getMessage(),
                        "fallbackToManual", true,
                        "retryAfterSeconds", ex.getRetryAfterSeconds()
                ));
    }

    private static ResponseEntity<Map<String, Object>> errorBody(
            HttpStatus status, String code, String message, boolean fallbackToManual) {
        return ResponseEntity.status(status).body(Map.of(
                "code", code,
                "message", message,
                "fallbackToManual", fallbackToManual
        ));
    }

    private static String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String remote = request.getRemoteAddr();
        return (remote == null || remote.isBlank()) ? "unknown" : remote;
    }
}
