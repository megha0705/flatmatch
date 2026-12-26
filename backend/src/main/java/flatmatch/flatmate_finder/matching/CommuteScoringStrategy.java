package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.util.CommuteUtils;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class CommuteScoringStrategy extends AbstractScoringStrategy {

    public CommuteScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "commute"; }
    @Override public String label() { return "Commute"; }

    /** Without commute context the factor is skipped, never scored as zero distance. */
    @Override
    public FactorResult score(Preferences me, Preferences other) {
        return skipped();
    }

    @Override
    public FactorResult score(Preferences me, Preferences other, MatchContext context) {
        if (context == null) {
            return skipped();
        }
        Double myScore = CommuteUtils.personScore(context.seekerToListingDistanceKm());
        Double theirScore = CommuteUtils.personScore(context.hostToListingDistanceKm());
        Double combined = CommuteUtils.combinedScore(myScore, theirScore);
        if (combined == null) {
            return skipped();
        }

        String summary;
        if (combined >= 0.75) {
            summary = "Both commute locations are very close to this room";
        } else if (combined >= 0.5) {
            summary = "Both commute locations are reasonably close to this room";
        } else if (combined > 0.0) {
            summary = "One commute location is far from this room";
        } else {
            summary = "At least one commute location is 15 km or more from this room";
        }
        // Keep the explanation user-friendly: show straight-line distances only, not the formula.
        String reason = String.format(
                Locale.ROOT,
                "%s (%.1f km and %.1f km straight-line from this room).",
                summary,
                context.seekerToListingDistanceKm(),
                context.hostToListingDistanceKm());
        return result(combined, reason);
    }
}
