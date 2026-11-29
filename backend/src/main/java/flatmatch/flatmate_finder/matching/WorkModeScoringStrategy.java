package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.WorkMode;
import org.springframework.stereotype.Component;

@Component
public class WorkModeScoringStrategy extends AbstractScoringStrategy {

    public WorkModeScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "workMode"; }
    @Override public String label() { return "Work routine"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        WorkMode a = me.getWorkMode();
        WorkMode b = other.getWorkMode();
        if (a == null || b == null) return skipped();

        if (a == b) {
            return result(1.0, switch (a) {
                case WFH -> "You both work from home";
                case OFFICE -> "You both work from an office";
                case HYBRID -> "You both work a hybrid schedule";
            });
        }
        if (a == WorkMode.HYBRID || b == WorkMode.HYBRID) {
            return result(0.85, "Work routines fit together");
        }
        return result(0.7, "One of you works from home, the other from an office");
    }
}