package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.repository.PreferencesRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserLocationResolver {

    private final PreferencesRepository preferencesRepository;

    /**
     * Preferences own the user's mode; the user mirror is only a fallback for
     * accounts created before preferences were saved.
     */
    public LookingFor effectiveLookingFor(User user) {
        if (user == null) {
            return null;
        }
        if (user.getId() == null) {
            return user.getLookingFor();
        }
        return preferencesRepository.findById(user.getId())
                .map(Preferences::getLookingFor)
                .orElse(user.getLookingFor());
    }
}
