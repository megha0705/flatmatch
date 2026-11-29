package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.GuestPolicy;
import org.springframework.stereotype.Component;

@Component
public class GuestsScoringStrategy extends AbstractScoringStrategy {

    public GuestsScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "guests"; }
    @Override public String label() { return "Guests"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        GuestPolicy a = me.getGuests();
        GuestPolicy b = other.getGuests();
        if (a == null || b == null) return skipped();

        // the enum order is the scale: NEVER, SOMETIMES, OFTEN
        int gap = Math.abs(a.ordinal() - b.ordinal());
        double score = 1.0 - gap / 2.0;

        if (gap == 0) return result(score, "Same approach to having guests over");
        if (gap == 1) return result(score, "Slightly different views on guests");
        return result(score, "You want " + want(a) + ", they want " + want(b));
    }

    private static String want(GuestPolicy g) {
        return switch (g) {
            case NEVER -> "no guests";
            case SOMETIMES -> "occasional guests";
            case OFTEN -> "frequent guests";
        };
    }
}