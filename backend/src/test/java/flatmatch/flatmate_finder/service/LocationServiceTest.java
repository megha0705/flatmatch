package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.LocationRequest;
import flatmatch.flatmate_finder.dto.LocationResponse;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LocationServiceTest {

    private static final String EMAIL = "user@example.com";

    @Mock
    private UserRepository userRepository;
    @Mock
    private UserLocationResolver locationResolver;

    @InjectMocks
    private LocationService locationService;

    private User stubUser(LookingFor effectiveMode) {
        User user = User.builder()
                .id(UUID.randomUUID())
                .email(EMAIL)
                .build();
        when(userRepository.findByEmailIgnoreCase(EMAIL)).thenReturn(Optional.of(user));
        when(locationResolver.effectiveLookingFor(user)).thenReturn(effectiveMode);
        return user;
    }

    private static LocationRequest request(String city, Double lat, Double lng, Integer radiusKm) {
        LocationRequest request = new LocationRequest();
        request.setCity(city);
        request.setLatitude(lat);
        request.setLongitude(lng);
        request.setRadiusKm(radiusKm);
        return request;
    }

    private static void assertBadRequest(ResponseStatusException error) {
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
    }

    @Test
    void saveSeekerWritesOnlySeekerStorageAndLeavesModeUntouched() {
        User user = stubUser(LookingFor.NEED_ROOM);
        user.setLookingFor(LookingFor.HAVE_ROOM); // mirror says host, preferences resolved seeker
        user.setHostCity("Pune");
        user.setHostLatitude(18.5204);
        user.setHostLongitude(73.8567);
        user.setHostLocationConfigured(true);

        LocationResponse response = locationService.save(
                EMAIL, request("  Bengaluru  ", 12.971612, 77.594612, 5));

        assertEquals(LookingFor.HAVE_ROOM, user.getLookingFor());
        assertEquals(LookingFor.NEED_ROOM, response.getLookingFor());
        assertEquals("Bengaluru", user.getSeekerCity());
        assertEquals(12.97161, user.getSeekerLatitude());
        assertEquals(77.59461, user.getSeekerLongitude());
        assertEquals(5, user.getSeekerRadiusKm());
        assertTrue(user.isSeekerLocationConfigured());
        assertEquals("Pune", user.getHostCity());
        assertEquals(18.5204, user.getHostLatitude());
        assertEquals(73.8567, user.getHostLongitude());
        assertTrue(user.isHostLocationConfigured());
        assertEquals(5, response.getRadiusKm());
        verify(userRepository).save(user);
    }

    @ParameterizedTest
    @ValueSource(ints = {2, 5, 10})
    void saveSeekerAcceptsConfiguredRadiusPresets(int radiusKm) {
        User user = stubUser(LookingFor.NEED_ROOM);

        LocationResponse response = locationService.save(
                EMAIL, request("Pune", 18.5204, 73.8567, radiusKm));

        assertEquals(radiusKm, user.getSeekerRadiusKm());
        assertEquals(radiusKm, response.getRadiusKm());
        assertTrue(user.isSeekerLocationConfigured());
    }

    @Test
    void saveSeekerRejectsMissingOrUnsupportedRadius() {
        User user = stubUser(LookingFor.NEED_ROOM);

        for (Integer radiusKm : List.of(1, 3, 7, 20, 100)) {
            ResponseStatusException error = assertThrows(
                    ResponseStatusException.class,
                    () -> locationService.save(EMAIL, request("Pune", 18.5204, 73.8567, radiusKm)));
            assertBadRequest(error);
        }

        ResponseStatusException missing = assertThrows(
                ResponseStatusException.class,
                () -> locationService.save(EMAIL, request("Pune", 18.5204, 73.8567, null)));
        assertBadRequest(missing);
        verify(userRepository, never()).save(any());
        assertNull(user.getSeekerRadiusKm());
    }

    @Test
    void saveSeekerRejectsMissingSearchCenter() {
        User user = stubUser(LookingFor.NEED_ROOM);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> locationService.save(EMAIL, request("Pune", null, null, 5)));

        assertBadRequest(error);
        verify(userRepository, never()).save(any());
        assertNull(user.getSeekerLatitude());
    }

    @Test
    void saveSeekerRejectsPartialCoordinates() {
        User user = stubUser(LookingFor.NEED_ROOM);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> locationService.save(EMAIL, request("Pune", 18.5204, null, 5)));

        assertBadRequest(error);
        verify(userRepository, never()).save(any());
        assertNull(user.getSeekerLatitude());
    }

    @Test
    void saveHostWritesFlatPinWithoutChangingSeekerSettings() {
        User user = stubUser(LookingFor.HAVE_ROOM);
        user.setLookingFor(LookingFor.NEED_ROOM); // mirror differs; preferences own HAVE_ROOM
        user.setSeekerCity("Bengaluru");
        user.setSeekerLatitude(12.9716);
        user.setSeekerLongitude(77.5946);
        user.setSeekerRadiusKm(7);
        user.setSeekerLocationConfigured(true);

        LocationResponse response = locationService.save(
                EMAIL, request("Mumbai", 19.0760, 72.8777, null));

        assertEquals(LookingFor.NEED_ROOM, user.getLookingFor());
        assertEquals(LookingFor.HAVE_ROOM, response.getLookingFor());
        assertEquals("Mumbai", user.getHostCity());
        assertEquals(19.0760, user.getHostLatitude());
        assertEquals(72.8777, user.getHostLongitude());
        assertTrue(user.isHostLocationConfigured());
        assertEquals("Bengaluru", user.getSeekerCity());
        assertEquals(7, user.getSeekerRadiusKm());
        assertTrue(user.isSeekerLocationConfigured());
        assertNull(response.getRadiusKm());
        assertEquals("Mumbai", response.getCity());
        verify(userRepository).save(user);
    }

    @ParameterizedTest
    @ValueSource(ints = {2, 5, 7, 10})
    void saveHostRejectsAnyRadiusWithBadRequest(int radiusKm) {
        User user = stubUser(LookingFor.HAVE_ROOM);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> locationService.save(EMAIL, request("Mumbai", 19.0760, 72.8777, radiusKm)));

        assertBadRequest(error);
        verify(userRepository, never()).save(any());
        assertNull(user.getHostCity());
        assertNull(user.getSeekerRadiusKm());
    }

    @Test
    void saveHostRejectsMissingFlatLocation() {
        User user = stubUser(LookingFor.HAVE_ROOM);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> locationService.save(EMAIL, request("Mumbai", null, null, null)));

        assertBadRequest(error);
        verify(userRepository, never()).save(any());
        assertNull(user.getHostLatitude());
    }

    @Test
    void saveRejectsMissingMode() {
        User user = stubUser(null);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> locationService.save(EMAIL, new LocationRequest()));

        assertBadRequest(error);
        verify(userRepository, never()).save(any());
    }

    @Test
    void skipSeekerUsesDefaultSearchCenterAndRadius() {
        User user = stubUser(LookingFor.NEED_ROOM);
        user.setLookingFor(LookingFor.HAVE_ROOM);
        user.setHostCity("Pune");
        user.setHostLatitude(18.5204);
        user.setHostLongitude(73.8567);
        user.setHostLocationConfigured(true);

        LocationResponse response = locationService.skip(EMAIL);

        assertEquals(LookingFor.HAVE_ROOM, user.getLookingFor());
        assertEquals("Bengaluru", user.getSeekerCity());
        assertEquals(12.9716, user.getSeekerLatitude());
        assertEquals(77.5946, user.getSeekerLongitude());
        assertEquals(10, user.getSeekerRadiusKm());
        assertTrue(user.isSeekerLocationConfigured());
        assertEquals(LookingFor.NEED_ROOM, response.getLookingFor());
        assertEquals(10, response.getRadiusKm());
        assertEquals("Pune", user.getHostCity());
        assertEquals(18.5204, user.getHostLatitude());
        assertEquals(73.8567, user.getHostLongitude());
        assertTrue(user.isHostLocationConfigured());
        verify(userRepository).save(user);
    }

    @Test
    void skipHostPreservesSeparateSeekerStorageAndMode() {
        User user = stubUser(LookingFor.HAVE_ROOM);
        user.setLookingFor(LookingFor.NEED_ROOM);
        user.setSeekerCity("Pune");
        user.setSeekerLatitude(18.5204);
        user.setSeekerLongitude(73.8567);
        user.setSeekerRadiusKm(7);
        user.setSeekerLocationConfigured(true);

        LocationResponse response = locationService.skip(EMAIL);

        assertEquals(LookingFor.NEED_ROOM, user.getLookingFor());
        assertEquals(LookingFor.HAVE_ROOM, response.getLookingFor());
        assertEquals("Bengaluru", user.getHostCity());
        assertEquals(12.9716, user.getHostLatitude());
        assertEquals(77.5946, user.getHostLongitude());
        assertTrue(user.isHostLocationConfigured());
        assertEquals("Pune", user.getSeekerCity());
        assertEquals(18.5204, user.getSeekerLatitude());
        assertEquals(73.8567, user.getSeekerLongitude());
        assertEquals(7, user.getSeekerRadiusKm());
        assertTrue(user.isSeekerLocationConfigured());
        assertNull(response.getRadiusKm());
        verify(userRepository).save(user);
    }

    @Test
    void skipSeekerPreservesLegacyRadius() {
        User user = stubUser(LookingFor.NEED_ROOM);
        user.setSeekerRadiusKm(7);

        locationService.skip(EMAIL);

        assertEquals(7, user.getSeekerRadiusKm());
        assertTrue(user.isSeekerLocationConfigured());
        verify(userRepository).save(user);
    }

    @Test
    void skipHostUsesDefaultFlatLocationWithoutCreatingSeekerRadius() {
        User user = stubUser(LookingFor.HAVE_ROOM);

        LocationResponse response = locationService.skip(EMAIL);

        assertEquals("Bengaluru", user.getHostCity());
        assertEquals(12.9716, user.getHostLatitude());
        assertEquals(77.5946, user.getHostLongitude());
        assertEquals(LookingFor.HAVE_ROOM, response.getLookingFor());
        assertTrue(user.isHostLocationConfigured());
        assertNull(user.getSeekerCity());
        assertNull(user.getSeekerRadiusKm());
        assertNull(response.getRadiusKm());
        verify(userRepository).save(user);
    }
}
