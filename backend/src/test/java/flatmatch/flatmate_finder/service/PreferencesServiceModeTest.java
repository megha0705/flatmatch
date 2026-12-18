package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.LookingForResponse;
import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.repository.PreferencesRepository;
import flatmatch.flatmate_finder.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PreferencesServiceModeTest {

    private static final String EMAIL = "user@example.com";

    @Mock
    private UserRepository userRepository;
    @Mock
    private PreferencesRepository preferencesRepository;

    @InjectMocks
    private PreferencesService preferencesService;

    @Test
    void setLookingForUpdatesPreferencesAndUserMirror() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).email(EMAIL).lookingFor(LookingFor.NEED_ROOM).build();
        Preferences prefs = Preferences.builder().userId(id).lookingFor(LookingFor.NEED_ROOM).build();
        when(userRepository.findByEmailIgnoreCase(EMAIL)).thenReturn(Optional.of(user));
        when(preferencesRepository.findById(id)).thenReturn(Optional.of(prefs));

        LookingForResponse response = preferencesService.setLookingFor(EMAIL, LookingFor.HAVE_ROOM);

        assertEquals(LookingFor.HAVE_ROOM, response.lookingFor());
        assertEquals(LookingFor.HAVE_ROOM, user.getLookingFor());
        assertEquals(LookingFor.HAVE_ROOM, prefs.getLookingFor());
        verify(userRepository).save(user);
        verify(preferencesRepository).save(prefs);
    }

    @Test
    void setLookingForWorksBeforePreferencesExist() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).email(EMAIL).build();
        when(userRepository.findByEmailIgnoreCase(EMAIL)).thenReturn(Optional.of(user));
        when(preferencesRepository.findById(id)).thenReturn(Optional.empty());

        preferencesService.setLookingFor(EMAIL, LookingFor.NEED_ROOM);

        assertEquals(LookingFor.NEED_ROOM, user.getLookingFor());
        verify(userRepository).save(user);
        verify(preferencesRepository, never()).save(any());
    }

    @Test
    void setLookingForRequiresValue() {
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> preferencesService.setLookingFor(EMAIL, null));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        verifyNoInteractions(userRepository, preferencesRepository);
    }
}
