package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.Gender;
import flatmatch.flatmate_finder.entity.enums.GenderPreference;

/** Rules that exclude a pair completely, before any scoring happens. */
public final class HardFilters {

    private HardFilters() {}

    /** Both people's gender preferences must be satisfied. */
    public static boolean genderCompatible(Preferences seekerPreferences, Gender seekerGender, Preferences hostPreferences, Gender hostGender) {
        return accepts(seekerPreferences.getGenderPreference(), seekerGender, hostGender)
                && accepts(hostPreferences.getGenderPreference(), hostGender, seekerGender);
    }

    private static boolean accepts(GenderPreference preference, Gender mine, Gender theirs) {
        if (preference == null) return true;
        switch (preference) {
            case MALE:
                return theirs == Gender.MALE;
            case FEMALE:
                return theirs == Gender.FEMALE;
            case SAME_GENDER:
                // "same gender" cannot be checked if someone did not state one
                return mine != null && mine != Gender.PREFER_NOT_TO_SAY && mine == theirs;
            default:
                return true;
        }
    }
}