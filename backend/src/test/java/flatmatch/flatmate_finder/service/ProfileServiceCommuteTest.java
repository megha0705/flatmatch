package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.ProfileRequest;
import flatmatch.flatmate_finder.dto.ProfileResponse;
import flatmatch.flatmate_finder.entity.Profile;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.Gender;
import flatmatch.flatmate_finder.entity.enums.Occupation;
import flatmatch.flatmate_finder.repository.BlockRepository;
import flatmatch.flatmate_finder.repository.ProfileRepository;
import flatmatch.flatmate_finder.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProfileServiceCommuteTest {

    @Mock private UserRepository userRepository;
    @Mock private ProfileRepository profileRepository;
    @Mock private BlockRepository blockRepository;
    @Mock private ImageStorageService images;

    @InjectMocks private ProfileService profileService;

    private UUID userId;
    private User user;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        user = User.builder()
                .id(userId)
                .email("seeker@example.com")
                .passwordHash("hash")
                .emailVerified(true)
                .build();
    }

    @Test
    void addsCommuteLocationAndReturnsSavedDetails() {
        when(userRepository.findByEmailIgnoreCase("seeker@example.com"))
                .thenReturn(Optional.of(user));
        when(profileRepository.findById(userId)).thenReturn(Optional.empty());
        when(profileRepository.save(any(Profile.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ProfileResponse response = profileService.save("seeker@example.com",
                request("IISc Bengaluru", 12.991612, 77.571239));

        assertEquals("IISc Bengaluru", response.getWorkLabel());
        // Rounded to 2 decimals so an exact workplace is not stored.
        assertEquals(12.99, response.getWorkLat());
        assertEquals(77.57, response.getWorkLng());
        verify(profileRepository).save(any(Profile.class));
    }

    @Test
    void editsExistingCommuteLocation() {
        Profile existing = Profile.builder()
                .userId(userId).user(user).name("Old").age((short) 22)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.STUDENT)
                .workLabel("Old college").workLat(12.93).workLng(77.60)
                .build();
        when(userRepository.findByEmailIgnoreCase("seeker@example.com"))
                .thenReturn(Optional.of(user));
        when(profileRepository.findById(userId)).thenReturn(Optional.of(existing));
        when(profileRepository.save(any(Profile.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ProfileResponse response = profileService.save("seeker@example.com",
                request("New office", 19.076, 72.8777));

        assertEquals("New office", response.getWorkLabel());
        assertEquals(19.08, response.getWorkLat());
        assertEquals(72.88, response.getWorkLng());
        assertSame(existing, profileRepository.save(existing));
    }

    @Test
    void removesCommuteLocationWhenCoordinatesAndLabelAreCleared() {
        Profile existing = Profile.builder()
                .userId(userId).user(user).name("Old").age((short) 22)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.STUDENT)
                .workLabel("Old college").workLat(12.93).workLng(77.60)
                .build();
        when(userRepository.findByEmailIgnoreCase("seeker@example.com"))
                .thenReturn(Optional.of(user));
        when(profileRepository.findById(userId)).thenReturn(Optional.of(existing));
        when(profileRepository.save(any(Profile.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ProfileResponse response = profileService.save("seeker@example.com",
                request(null, null, null));

        assertNull(response.getWorkLabel());
        assertNull(response.getWorkLat());
        assertNull(response.getWorkLng());
        assertFalse(existing.hasWorkplace());
    }

    @Test
    void rejectsInvalidOrPartialCommuteCoordinates() {
        when(userRepository.findByEmailIgnoreCase("seeker@example.com"))
                .thenReturn(Optional.of(user));

        assertBadRequest(request("Bad lat", 90.5, 77.59));
        assertBadRequest(request("Bad lng", 12.97, -180.5));
        assertBadRequest(request("NaN lat", Double.NaN, 77.59));
        assertBadRequest(request("Infinite lng", 12.97, Double.POSITIVE_INFINITY));
        assertBadRequest(request("Only lat", 12.97, null));

        verify(profileRepository, never()).save(any(Profile.class));
    }

    private void assertBadRequest(ProfileRequest request) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> profileService.save("seeker@example.com", request));
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
    }

    private static ProfileRequest request(String workLabel, Double workLat, Double workLng) {
        return new ProfileRequest(
                "Test User", (short) 24, Gender.FEMALE, "Bengaluru",
                Occupation.STUDENT, "IISc", "Hello", workLabel, workLat, workLng);
    }
}
