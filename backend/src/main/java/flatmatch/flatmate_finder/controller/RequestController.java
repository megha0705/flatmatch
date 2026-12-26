package flatmatch.flatmate_finder.controller;

import flatmatch.flatmate_finder.dto.PageResponse;
import flatmatch.flatmate_finder.dto.RequestResponse;
import flatmatch.flatmate_finder.dto.SendRequest;
import flatmatch.flatmate_finder.service.RequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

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
}
