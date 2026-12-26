package flatmatch.flatmate_finder.matching;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

/** Tunable matching settings. Override any of them under app.matching in application.yml. */
@Component
@ConfigurationProperties(prefix = "app.matching")
@Getter
@Setter
public class MatchingProperties {

    private static final Map<String, Double> DEFAULT_WEIGHTS = Map.ofEntries(
            Map.entry("sleepSchedule", 20.0),
            Map.entry("cleanliness", 20.0),
            Map.entry("budget", 20.0),
            Map.entry("smoking", 15.0),
            Map.entry("commute", 15.0),
            Map.entry("noiseLevel", 10.0),
            Map.entry("guests", 10.0),
            Map.entry("diet", 10.0),
            Map.entry("drinking", 5.0),
            Map.entry("workMode", 5.0),
            Map.entry("moveInDate", 5.0));

    /** Overrides for the default weights, keyed by factor key. Use 0 to switch a factor off. */
    private Map<String, Double> weights = new HashMap<>();

    /** A must-have factor scoring below this excludes the pair completely. */
    private double dealBreakerThreshold = 0.4;

    private int greatMinScore = 80;
    private int goodMinScore = 65;

    public double weightOf(String key) {
        Double override = weights.get(key);
        if (override != null) {
            return Math.max(0.0, override);
        }
        return DEFAULT_WEIGHTS.getOrDefault(key, 0.0);
    }
}