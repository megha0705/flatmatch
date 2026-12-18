package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.LocationRequest;
import flatmatch.flatmate_finder.dto.LocationResponse;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.repository.UserRepository;
import flatmatch.flatmate_finder.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class LocationService {

    private static final Set<Integer> ALLOWED_RADIUS_KM = Set.of(2, 5, 10);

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
    private final UserLocationResolver locationResolver;

    @Transactional(readOnly = true)
    public LocationResponse getMine(String email) {
        User me = currentUser(email);
        return toResponse(me, locationResolver.effectiveLookingFor(me));
    }

    @Transactional
    public LocationResponse save(String email, LocationRequest req) {
        User me = currentUser(email);
        LookingFor mode = requireMode(me);

        if ((req.getLatitude() == null) != (req.getLongitude() == null)) {
            throw bad("Provide both latitude and longitude, or neither");
        }

        if (mode == LookingFor.NEED_ROOM) {
            if (req.getLatitude() == null || req.getLongitude() == null) {
                throw bad("Provide a search center with latitude and longitude");
            }
            if (req.getRadiusKm() == null || !ALLOWED_RADIUS_KM.contains(req.getRadiusKm())) {
                throw bad("radiusKm must be one of 2, 5, or 10");
            }
            String city = resolveCity(req.getCity(), me.getSeekerCity());
            double[] coords = new double[] {
                    GeoUtils.round5(req.getLatitude()), GeoUtils.round5(req.getLongitude())
            };

            me.setSeekerCity(city);
            me.setSeekerLatitude(coords[0]);
            me.setSeekerLongitude(coords[1]);
            me.setSeekerRadiusKm(req.getRadiusKm());
            me.setSeekerLocationConfigured(true);
        } else {
            if (req.getRadiusKm() != null) {
                throw bad("Hosts cannot save a search radius");
            }
            if (req.getLatitude() == null || req.getLongitude() == null) {
                throw bad("Provide your flat location with latitude and longitude");
            }
            String city = resolveCity(req.getCity(), me.getHostCity());
            double[] coords = new double[] {
                    GeoUtils.round5(req.getLatitude()), GeoUtils.round5(req.getLongitude())
            };

            me.setHostCity(city);
            me.setHostLatitude(coords[0]);
            me.setHostLongitude(coords[1]);
            me.setHostLocationConfigured(true);
        }

        userRepository.save(me);
        return toResponse(me, mode);
    }

    @Transactional
    public LocationResponse skip(String email) {
        User me = currentUser(email);
        LookingFor mode = requireMode(me);

        if (mode == LookingFor.NEED_ROOM) {
            String city = resolveCity(null, me.getSeekerCity());
            double[] coords = resolveCoordinates(
                    null, null, me.getSeekerLatitude(), me.getSeekerLongitude(), city);
            int radius = me.getSeekerRadiusKm() != null
                    ? me.getSeekerRadiusKm()
                    : GeoUtils.DEFAULT_RADIUS_KM;

            me.setSeekerCity(city);
            me.setSeekerLatitude(coords[0]);
            me.setSeekerLongitude(coords[1]);
            me.setSeekerRadiusKm(radius);
            me.setSeekerLocationConfigured(true);
        } else {
            String city = resolveCity(null, me.getHostCity());
            double[] coords = resolveCoordinates(
                    null, null, me.getHostLatitude(), me.getHostLongitude(), city);

            me.setHostCity(city);
            me.setHostLatitude(coords[0]);
            me.setHostLongitude(coords[1]);
            me.setHostLocationConfigured(true);
        }

        userRepository.save(me);
        return toResponse(me, mode);
    }

    private LookingFor requireMode(User user) {
        LookingFor mode = locationResolver.effectiveLookingFor(user);
        if (mode == null) {
            throw bad("Choose whether you are looking for a room or hosting one before setting a location");
        }
        return mode;
    }

    private static String resolveCity(String requested, String existing) {
        if (requested != null && !requested.isBlank()) {
            return requested.trim();
        }
        return existing != null && !existing.isBlank() ? existing : GeoUtils.DEFAULT_CITY;
    }

    private static double[] resolveCoordinates(Double lat, Double lng,
                                               Double existingLat, Double existingLng,
                                               String city) {
        if (lat != null && lng != null) {
            return new double[] { GeoUtils.round5(lat), GeoUtils.round5(lng) };
        }
        if (existingLat != null && existingLng != null) {
            return new double[] { existingLat, existingLng };
        }
        return defaultCoordsForCity(city);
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

    private static LocationResponse toResponse(User u, LookingFor mode) {
        LocationResponse.LocationResponseBuilder response = LocationResponse.builder()
                .lookingFor(mode);
        if (mode == LookingFor.NEED_ROOM) {
            return response
                    .city(u.getSeekerCity())
                    .latitude(u.getSeekerLatitude())
                    .longitude(u.getSeekerLongitude())
                    .radiusKm(u.getSeekerRadiusKm())
                    .locationConfigured(u.isSeekerLocationConfigured())
                    .build();
        }
        if (mode == LookingFor.HAVE_ROOM) {
            return response
                    .city(u.getHostCity())
                    .latitude(u.getHostLatitude())
                    .longitude(u.getHostLongitude())
                    .radiusKm(null)
                    .locationConfigured(u.isHostLocationConfigured())
                    .build();
        }
        return response.locationConfigured(false).build();
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
