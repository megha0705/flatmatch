package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.repository.PreferencesRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserLocationResolverTest {

    @Mock
    private PreferencesRepository preferencesRepository;

    @InjectMocks
    private UserLocationResolver resolver;

    @Test
    void preferencesOwnModeWhenTheyExist() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).lookingFor(LookingFor.HAVE_ROOM).build();
        Preferences prefs = Preferences.builder().userId(id).lookingFor(LookingFor.NEED_ROOM).build();
        when(preferencesRepository.findById(id)).thenReturn(Optional.of(prefs));

        assertEquals(LookingFor.NEED_ROOM, resolver.effectiveLookingFor(user));
        verify(preferencesRepository).findById(id);
    }

    @Test
    void userMirrorIsFallbackWhenPreferencesDoNotExist() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).lookingFor(LookingFor.HAVE_ROOM).build();
        when(preferencesRepository.findById(id)).thenReturn(Optional.empty());

        assertEquals(LookingFor.HAVE_ROOM, resolver.effectiveLookingFor(user));
    }

    @Test
    void resolvesNullForMissingUser() {
        assertNull(resolver.effectiveLookingFor(null));
    }
}
