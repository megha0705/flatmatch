package flatmatch.flatmate_finder.controller;

import flatmatch.flatmate_finder.dto.PageResponse;
import flatmatch.flatmate_finder.dto.RequestResponse;
import flatmatch.flatmate_finder.dto.SendRequest;
import flatmatch.flatmate_finder.service.RequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/requests")
@RequiredArgsConstructor
public class RequestController {

    private final RequestService requestService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RequestResponse send(@Valid @RequestBody SendRequest request, Authentication auth) {
        return requestService.send(auth.getName(), request);
    }

    @PutMapping("/{id}/accept")
    public RequestResponse accept(@PathVariable UUID id, Authentication auth) {
        return requestService.accept(auth.getName(), id);
    }

    @PutMapping("/{id}/decline")
    public RequestResponse decline(@PathVariable UUID id, Authentication auth) {
        return requestService.decline(auth.getName(), id);
    }

    @GetMapping("/incoming")
    public PageResponse<RequestResponse> incoming(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication auth) {
        return requestService.incoming(auth.getName(), page, size);
    }

    @GetMapping("/outgoing")
    public PageResponse<RequestResponse> outgoing(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication auth) {
        return requestService.outgoing(auth.getName(), page, size);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleStatusException(ResponseStatusException ex) {
        HttpStatusCode status = ex.getStatusCode();
        String message = ex.getReason();
        if (message == null || message.isBlank()) {
            message = status instanceof HttpStatus httpStatus
                    ? httpStatus.getReasonPhrase()
                    : "Request failed";
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status.value());
        body.put("error", status instanceof HttpStatus httpStatus
                ? httpStatus.getReasonPhrase()
                : "Error");
        body.put("message", message);
        return ResponseEntity.status(status).body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidationException(
            MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": "
                        + (error.getDefaultMessage() != null
                        ? error.getDefaultMessage()
                        : "invalid value"))
                .collect(Collectors.joining("; "));
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", HttpStatus.BAD_REQUEST.value());
        body.put("error", HttpStatus.BAD_REQUEST.getReasonPhrase());
        body.put("message", message.isBlank() ? "Invalid request payload" : message);
        return ResponseEntity.badRequest().body(body);
    }
}
