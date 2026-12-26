package flatmatch.flatmate_finder.matching;

/**
 * Optional context outside Preferences needed to score contextual factors such as commute.
 * Distances are straight-line kilometres from each person's commute anchor to the room.
 */
public record MatchContext(
        Double seekerToListingDistanceKm,
        Double hostToListingDistanceKm
) {
}
