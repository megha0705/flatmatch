package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.LocationRequest;
import flatmatch.flatmate_finder.dto.LocationResponse;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.repository.PreferencesRepository;
import flatmatch.flatmate_finder.repository.UserRepository;
import flatmatch.flatmate_finder.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class LocationService {

    private static final Map<String, double[]> CITY_DEFAULT_COORDS = Map.of(
            "bengaluru", new double[] { 12.9716, 77.5946 },
            "bangalore", new double[] { 12.9716, 77.5946 },
            "mumbai", new double[] { 19.0760, 72.8777 },
            "pune", new double[] { 18.5204, 73.8567 },
            "delhi ncr", new double[] { 28.6139, 77.2090 },
            "kolkata", new double[] { 22.5726, 88.3639 },
            "hyderabad", new double[] { 17.3850, 78.4867 },
            "chennai", new double[] { 13.0827, 80.2707 }
    );

    private final UserRepository userRepository;
    private final PreferencesRepository preferencesRepository;

    @Transactional(readOnly = true)
    public LocationResponse getMine(String email) {
        User me = currentUser(email);
        return toResponse(me);
    }

    @Transactional
    public LocationResponse save(String email, LocationRequest req) {
        User me = currentUser(email);

        if ((req.getLatitude() == null) != (req.getLongitude() == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide both latitude and longitude, or neither");
        }

        if (req.getLookingFor() != null) {
            me.setLookingFor(req.getLookingFor());
            preferencesRepository.findById(me.getId()).ifPresent(prefs -> {
                prefs.setLookingFor(req.getLookingFor());
                preferencesRepository.save(prefs);
            });
        }

        String city = (req.getCity() != null && !req.getCity().isBlank())
                ? req.getCity().trim()
                : (me.getLocationCity() != null ? me.getLocationCity() : GeoUtils.DEFAULT_CITY);
        me.setLocationCity(city);

        if (req.getLatitude() != null && req.getLongitude() != null) {
            me.setLatitude(GeoUtils.round5(req.getLatitude()));
            me.setLongitude(GeoUtils.round5(req.getLongitude()));
        } else if (me.getLatitude() == null || me.getLongitude() == null) {
            double[] coords = defaultCoordsForCity(city);
            me.setLatitude(coords[0]);
            me.setLongitude(coords[1]);
        }

        if (req.getRadiusKm() != null) {
            me.setRadiusKm(req.getRadiusKm());
        } else if (me.getRadiusKm() == null) {
            me.setRadiusKm(GeoUtils.DEFAULT_RADIUS_KM);
        }

        me.setLocationConfigured(true);
        userRepository.save(me);
        return toResponse(me);
    }

    @Transactional
    public LocationResponse skip(String email, LookingFor lookingFor) {
        User me = currentUser(email);
        if (lookingFor != null) {
            me.setLookingFor(lookingFor);
            preferencesRepository.findById(me.getId()).ifPresent(prefs -> {
                prefs.setLookingFor(lookingFor);
                preferencesRepository.save(prefs);
            });
        }

        String city = (me.getLocationCity() != null && !me.getLocationCity().isBlank())
                ? me.getLocationCity()
                : GeoUtils.DEFAULT_CITY;
        double[] coords = defaultCoordsForCity(city);

        me.setLocationCity(city);
        if (me.getLatitude() == null || me.getLongitude() == null) {
            me.setLatitude(coords[0]);
            me.setLongitude(coords[1]);
        }
        if (me.getRadiusKm() == null) {
            me.setRadiusKm(GeoUtils.DEFAULT_RADIUS_KM);
        }
        me.setLocationConfigured(true);
        userRepository.save(me);
        return toResponse(me);
    }

    private static double[] defaultCoordsForCity(String city) {
        if (city == null) {
            return new double[] { GeoUtils.DEFAULT_LAT, GeoUtils.DEFAULT_LNG };
        }
        return CITY_DEFAULT_COORDS.getOrDefault(
                city.trim().toLowerCase(),
                new double[] { GeoUtils.DEFAULT_LAT, GeoUtils.DEFAULT_LNG });
    }

    private User currentUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in"));
    }

    private static LocationResponse toResponse(User u) {
        return LocationResponse.builder()
                .lookingFor(u.getLookingFor())
                .city(u.getLocationCity())
                .latitude(u.getLatitude())
                .longitude(u.getLongitude())
                .radiusKm(u.getRadiusKm())
                .locationConfigured(u.isLocationConfigured())
                .build();
    }
}
