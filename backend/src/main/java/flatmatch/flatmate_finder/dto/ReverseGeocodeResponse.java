package flatmatch.flatmate_finder.dto;

/**
 * A readable address returned by reverse geocoding for a chosen map point.
 */
public record ReverseGeocodeResponse(
        String displayName,
        double lat,
        double lng) {
}
