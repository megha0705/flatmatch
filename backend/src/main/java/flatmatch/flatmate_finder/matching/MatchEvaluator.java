package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.Gender;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Decides whether two people can be matched, and how well they fit. Pure logic, no database. */
@Component
public class MatchEvaluator {

    private static final int MAX_HIGHLIGHTS = 3;

    private final List<ScoringStrategy> strategies;
    private final MatchingProperties props;

    // Spring injects every ScoringStrategy bean here, so a new factor is just a new class
    public MatchEvaluator(List<ScoringStrategy> strategies, MatchingProperties props) {
        this.strategies = List.copyOf(strategies);
        this.props = props;
    }

    public MatchResult evaluate(Preferences me, Gender myGender, Preferences other, Gender otherGender) {
        return evaluate(me, myGender, other, otherGender, null);
    }

    public MatchResult evaluate(Preferences me, Gender myGender, Preferences other, Gender otherGender,
                                MatchContext context) {
        // 1. hard filter: gender preferences, checked in both directions
        if (!HardFilters.genderCompatible(me, myGender, other, otherGender)) {
            return excluded("GENDER_PREFERENCE");
        }

        // 2. score every factor
        List<FactorResult> all = strategies.stream()
                .map(s -> context == null ? s.score(me, other) : s.score(me, other, context))
                .toList();

        // 3. hard filter: must-haves from either person
        Optional<String> broken = brokenDealBreaker(me, other, all);
        if (broken.isPresent()) {
            return excluded("DEAL_BREAKER:" + broken.get());
        }

        // 4. combine the factors that have data and a weight
        List<FactorResult> used = all.stream()
                .filter(FactorResult::isApplicable)
                .filter(f -> f.getWeight() > 0)
                .sorted(Comparator.comparingDouble(FactorResult::getWeight).reversed()
                        .thenComparing(FactorResult::getLabel))
                .toList();

        double totalWeight = used.stream().mapToDouble(FactorResult::getWeight).sum();
        double weighted = used.stream().mapToDouble(f -> f.getWeight() * f.getScore()).sum();
        int score = totalWeight == 0 ? 0 : (int) Math.round(weighted / totalWeight * 100);

        List<String> highlights = used.stream()
                .filter(f -> f.getTone() == FactorTone.GOOD)
                .sorted(Comparator.comparingDouble((FactorResult f) -> f.getWeight() * f.getScore()).reversed())
                .limit(MAX_HIGHLIGHTS)
                .map(FactorResult::getReason)
                .toList();

        List<String> warnings = used.stream()
                .filter(f -> f.getTone() == FactorTone.WARNING)
                .map(FactorResult::getReason)
                .toList();

        return MatchResult.builder()
                .eligible(true)
                .score(score)
                .band(bandFor(score))
                .factors(used)
                .highlights(highlights)
                .warnings(warnings)
                .build();
    }

    private Optional<String> brokenDealBreaker(Preferences me, Preferences other, List<FactorResult> results) {
        Set<String> mustHaves = new HashSet<>();
        if (me.getDealBreakers() != null) mustHaves.addAll(me.getDealBreakers());
        if (other.getDealBreakers() != null) mustHaves.addAll(other.getDealBreakers());

        for (FactorResult r : results) {
            if (r.isApplicable()
                    && mustHaves.contains(r.getKey())
                    && r.getScore() < props.getDealBreakerThreshold()) {
                return Optional.of(r.getKey());
            }
        }
        return Optional.empty();
    }

    private MatchBand bandFor(int score) {
        if (score >= props.getGreatMinScore()) return MatchBand.GREAT;
        if (score >= props.getGoodMinScore()) return MatchBand.GOOD;
        return MatchBand.POSSIBLE;
    }

    private static MatchResult excluded(String reason) {
        return MatchResult.builder()
                .eligible(false)
                .score(0)
                .band(null)
                .factors(List.of())
                .highlights(List.of())
                .warnings(List.of())
                .exclusionReason(reason)
                .build();
    }
}