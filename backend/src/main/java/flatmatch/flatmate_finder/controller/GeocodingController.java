package flatmatch.flatmate_finder.controller;

import flatmatch.flatmate_finder.dto.GeocodeResponse;
import flatmatch.flatmate_finder.dto.ReverseGeocodeResponse;
import flatmatch.flatmate_finder.service.GeocodingService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/geocoding")
@RequiredArgsConstructor
public class GeocodingController {

    private final GeocodingService geocodingService;

    @GetMapping("/search")
    public List<GeocodeResponse> search(
            @RequestParam(name = "q", required = false) String query,
            Authentication auth) {
        return geocodingService.search(query);
    }

    @GetMapping("/reverse")
    public ReverseGeocodeResponse reverse(
            @RequestParam(name = "lat", required = false) Double lat,
            @RequestParam(name = "lng", required = false) Double lng,
            Authentication auth) {
        return geocodingService.reverse(lat, lng);
    }
}
