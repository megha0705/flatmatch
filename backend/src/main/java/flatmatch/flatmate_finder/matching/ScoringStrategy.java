package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;

/** Scores one factor. Add a new factor by adding one class that implements this. */
public interface ScoringStrategy {

    /** Matches the field name in Preferences, so it can also be used as a deal-breaker name. */
    String key();

    /** Human-friendly name shown in the breakdown. */
    String label();

    double weight();

    /** Must be symmetric in score: score(a, b) equals score(b, a). Only the wording may differ. */
    FactorResult score(Preferences me, Preferences other);
}