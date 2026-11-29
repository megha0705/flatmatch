package flatmatch.flatmate_finder.matching;

import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class MatchResult {

    /** False when a hard filter excluded the pair. Excluded pairs must never be shown. */
    private final boolean eligible;

    /** 0 to 100. */
    private final int score;

    /** Null when the pair is not eligible. */
    private final MatchBand band;

    /** Every factor that was scored, heaviest first. */
    private final List<FactorResult> factors;

    /** Up to three of the best reasons to match. */
    private final List<String> highlights;

    /** Things the two people may clash on. */
    private final List<String> warnings;

    /** Why the pair was excluded. For logs and tests only. Never return it in an API response,
     *  because it would reveal the other person's private must-haves. */
    private final String exclusionReason;
}