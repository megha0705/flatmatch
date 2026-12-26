package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.ListingResponse;
import flatmatch.flatmate_finder.dto.ListingSearchCriteria;
import flatmatch.flatmate_finder.entity.Listing;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.ListingStatus;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.entity.enums.RoomType;
import flatmatch.flatmate_finder.repository.BlockRepository;
import flatmatch.flatmate_finder.repository.ListingRepository;
import flatmatch.flatmate_finder.repository.ProfileRepository;
import flatmatch.flatmate_finder.repository.UserRepository;
import flatmatch.flatmate_finder.util.GeoUtils;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ListingPrivacyTest {

    private static final double HOST_LAT = 12.97842;
    private static final double HOST_LNG = 77.64083;

    @Mock
    private ListingRepository listingRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ProfileRepository profileRepository;
    @Mock
    private BlockRepository blockRepository;
    @Mock
    private ImageStorageService imageStorageService;
    @Mock
    private UserLocationResolver locationResolver;

    @InjectMocks
    private ListingService listingService;

    @Test
    void loggedInNonOwnerGetsExactPinOnListingDetail() {
        User host = User.builder()
                .id(UUID.randomUUID())
                .email("host@example.com")
                .emailVerified(true)
                .lookingFor(LookingFor.HAVE_ROOM)
                .build();
        User viewer = User.builder()
                .id(UUID.randomUUID())
                .email("viewer@example.com")
                .lookingFor(LookingFor.NEED_ROOM)
                .build();
        Listing listing = listing(host);

        when(userRepository.findByEmailIgnoreCase("viewer@example.com")).thenReturn(Optional.of(viewer));
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));

        ListingResponse response = listingService.get(listing.getId(), "viewer@example.com");

        assertFalse(response.isOwnedByMe());
        assertEquals(HOST_LAT, response.getLat());
        assertEquals(HOST_LNG, response.getLng());
        // The exact flat pin remains on the server-side entity for matching/filtering.
        assertEquals(HOST_LAT, listing.getLat());
        assertEquals(HOST_LNG, listing.getLng());
    }

    @Test
    void anonymousDetailAccessNeverReturnsExactPin() {
        User host = User.builder()
                .id(UUID.randomUUID())
                .email("host@example.com")
                .emailVerified(true)
                .lookingFor(LookingFor.HAVE_ROOM)
                .build();
        Listing listing = listing(host);

        ResponseStatusException anonymous = assertThrows(
                ResponseStatusException.class,
                () -> listingService.get(listing.getId(), null));
        assertEquals(HttpStatus.UNAUTHORIZED, anonymous.getStatusCode());

        ResponseStatusException blank = assertThrows(
                ResponseStatusException.class,
                () -> listingService.get(listing.getId(), "  "));
        assertEquals(HttpStatus.UNAUTHORIZED, blank.getStatusCode());
        verifyNoInteractions(listingRepository);
    }

    @Test
    void ownerStillReceivesExactPinForEditing() {
        User host = User.builder()
                .id(UUID.randomUUID())
                .email("host@example.com")
                .emailVerified(true)
                .lookingFor(LookingFor.HAVE_ROOM)
                .build();
        Listing listing = listing(host);
        when(userRepository.findByEmailIgnoreCase("host@example.com")).thenReturn(Optional.of(host));
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));

        ListingResponse response = listingService.get(listing.getId(), "host@example.com");

        assertTrue(response.isOwnedByMe());
        assertEquals(HOST_LAT, response.getLat());
        assertEquals(HOST_LNG, response.getLng());
        assertEquals(HOST_LAT, listing.getLat());
        assertEquals(HOST_LNG, listing.getLng());
    }

    @Test
    void publicSearchResponseNeverContainsSeekerCoordinates() {
        double seekerLat = 12.90001;
        double seekerLng = 77.50002;
        User seeker = User.builder()
                .id(UUID.randomUUID())
                .email("seeker@example.com")
                .lookingFor(LookingFor.NEED_ROOM)
                .seekerLatitude(seekerLat)
                .seekerLongitude(seekerLng)
                .seekerRadiusKm(5)
                .seekerLocationConfigured(true)
                .build();
        User host = User.builder()
                .id(UUID.randomUUID())
                .email("host@example.com")
                .emailVerified(true)
                .lookingFor(LookingFor.HAVE_ROOM)
                .build();
        Listing listing = listing(host);

        ListingSearchCriteria criteria = new ListingSearchCriteria();
        criteria.setCity("Bengaluru"); // city search, not the seeker's saved center
        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(listing)));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));

        Pageable pageable = PageRequest.of(0, 20);
        ListingResponse first = listingService.search(criteria, "seeker@example.com", pageable).getContent().get(0);
        ListingResponse second = listingService.search(criteria, "seeker@example.com", pageable).getContent().get(0);

        double[] cell = GeoUtils.approximateGridCell(listing.getLat(), listing.getLng());
        assertEquals(cell[0], first.getLat());
        assertEquals(cell[1], first.getLng());
        assertEquals(first.getLat(), second.getLat());
        assertEquals(first.getLng(), second.getLng());
        assertNotEquals(seekerLat, first.getLat());
        assertNotEquals(seekerLng, first.getLng());
        assertTrue(first.getLat() != listing.getLat() || first.getLng() != listing.getLng());
    }

    private static Listing listing(User host) {
        return Listing.builder()
                .id(UUID.randomUUID())
                .owner(host)
                .title("Sunny room")
                .city("Bengaluru")
                .locality("Indiranagar")
                .lat(HOST_LAT)
                .lng(HOST_LNG)
                .rentPerPerson(18000)
                .roomType(RoomType.PRIVATE_ROOM)
                .availableFrom(LocalDate.now().plusDays(5))
                .status(ListingStatus.ACTIVE)
                .build();
    }
}
