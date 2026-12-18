package flatmatch.flatmate_finder.dto;

/**
 * A small public result from the Nominatim geocoding proxy.
 */
public record GeocodeResponse(
        String name,
        String displayName,
        double lat,
        double lng) {
}
