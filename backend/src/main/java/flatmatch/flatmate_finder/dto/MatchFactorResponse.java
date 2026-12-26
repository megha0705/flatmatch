package flatmatch.flatmate_finder.dto;

import flatmatch.flatmate_finder.matching.FactorTone;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class MatchFactorResponse {

    private final String key;
    private final String label;
    /** 0 to 100 */
    private final int percent;
    private final FactorTone tone;
    private final String reason;
}