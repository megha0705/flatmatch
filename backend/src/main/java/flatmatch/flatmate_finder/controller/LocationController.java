package flatmatch.flatmate_finder.controller;

import flatmatch.flatmate_finder.dto.LocationRequest;
import flatmatch.flatmate_finder.dto.LocationResponse;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.service.LocationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/location")
@RequiredArgsConstructor
public class LocationController {

    private final LocationService locationService;

    @GetMapping("/me")
    public LocationResponse getMine(Authentication auth) {
        return locationService.getMine(auth.getName());
    }

    @PutMapping("/me")
    public LocationResponse save(@Valid @RequestBody LocationRequest request, Authentication auth) {
        return locationService.save(auth.getName(), request);
    }

    @PostMapping("/me/skip")
    public LocationResponse skip(
            @RequestParam(required = false) LookingFor lookingFor,
            Authentication auth) {
        return locationService.skip(auth.getName(), lookingFor);
    }
}
