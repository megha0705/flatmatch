package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.ListingResponse;
import flatmatch.flatmate_finder.dto.ListingSearchCriteria;
import flatmatch.flatmate_finder.dto.PageResponse;
import flatmatch.flatmate_finder.entity.Listing;
import flatmatch.flatmate_finder.entity.Profile;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.*;
import flatmatch.flatmate_finder.repository.*;
import flatmatch.flatmate_finder.util.CommuteUtils;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CommuteListingTest {

    @Mock private ListingRepository listingRepository;
    @Mock private UserRepository userRepository;
    @Mock private ProfileRepository profileRepository;
    @Mock private BlockRepository blockRepository;
    @Mock private ImageStorageService imageStorageService;
    @Mock private UserLocationResolver userLocationResolver;

    @InjectMocks private ListingService listingService;

    @Test
    void searchRanksListingsByCommuteAnchorAndReturnsStraightLineCommuteDistance() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId).email("seeker@example.com").passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .seekerLatitude(12.9716).seekerLongitude(77.5946).seekerRadiusKm(20)
                .seekerLocationConfigured(true)
                .build();
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.STUDENT)
                .workLabel("IISc").workLat(12.9910).workLng(77.5710)
                .build();

        UUID hostId = UUID.randomUUID();
        User host = User.builder()
                .id(hostId).email("host@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        Profile hostProfile = Profile.builder()
                .userId(hostId).user(host).name("Host").age((short) 26)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .build();

        // Near the search center but ~3 km from the commute anchor.
        Listing nearSearchCenter = listing(UUID.randomUUID(), host, "Near search center",
                12.9720, 77.5946, 15000);
        // Near the commute anchor (~0.1 km) but ~3.5 km from the search center.
        Listing nearCommute = listing(UUID.randomUUID(), host, "Near commute anchor",
                12.9915, 77.5715, 16000);

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(userLocationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(listingRepository.findAll(any(Specification.class), any(Sort.class)))
                .thenReturn(List.of(nearSearchCenter, nearCommute));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(hostProfile));

        PageResponse<ListingResponse> page = listingService.search(
                new ListingSearchCriteria(), "seeker@example.com",
                PageRequest.of(0, 10), "distance", "asc");

        assertEquals(2, page.getTotalElements());
        assertEquals(nearCommute.getId(), page.getContent().get(0).getId());
        assertEquals(nearSearchCenter.getId(), page.getContent().get(1).getId());

        ListingResponse first = page.getContent().get(0);
        double expectedCommute = round1(CommuteUtils.straightLineDistanceKm(
                12.9910, 77.5710, 12.9915, 77.5715));
        assertEquals(expectedCommute, first.getCommuteDistanceKm());
        assertEquals(expectedCommute, first.getDistanceKm());
        assertTrue(first.getCommuteDistanceKm() < 1.0);

        double expectedSecond = round1(CommuteUtils.straightLineDistanceKm(
                12.9910, 77.5710, 12.9720, 77.5946));
        assertEquals(expectedSecond, page.getContent().get(1).getCommuteDistanceKm());
        assertTrue(expectedSecond > 2.0);
        // Exact host pin is still masked in list responses.
        assertTrue(first.getLat() != nearCommute.getLat()
                || first.getLng() != nearCommute.getLng());
    }

    @Test
    void searchWithoutCommuteAnchorKeepsExistingSearchDistanceAndOmitsCommuteDistance() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId).email("seeker@example.com").passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .seekerLatitude(12.9716).seekerLongitude(77.5946).seekerRadiusKm(20)
                .seekerLocationConfigured(true)
                .build();
        // Profile exists but has no commute anchor.
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.STUDENT)
                .build();

        UUID hostId = UUID.randomUUID();
        User host = User.builder()
                .id(hostId).email("host@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        Profile hostProfile = Profile.builder()
                .userId(hostId).user(host).name("Host").age((short) 26)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .build();

        Listing nearSearchCenter = listing(UUID.randomUUID(), host, "Near search center",
                12.9720, 77.5946, 15000);
        Listing farther = listing(UUID.randomUUID(), host, "Farther",
                12.9900, 77.5900, 16000);

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(userLocationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(listingRepository.findAll(any(Specification.class), any(Sort.class)))
                .thenReturn(List.of(farther, nearSearchCenter));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(hostProfile));

        PageResponse<ListingResponse> page = listingService.search(
                new ListingSearchCriteria(), "seeker@example.com",
                PageRequest.of(0, 10), "distance", "asc");

        assertEquals(nearSearchCenter.getId(), page.getContent().get(0).getId());
        ListingResponse first = page.getContent().get(0);
        assertNull(first.getCommuteDistanceKm());
        double expectedSearchDistance = round1(CommuteUtils.straightLineDistanceKm(
                12.9716, 77.5946, 12.9720, 77.5946));
        assertEquals(expectedSearchDistance, first.getDistanceKm());
    }

    @Test
    void citySearchAlsoRanksByCommuteAnchorWhenDistanceSortIsRequested() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId).email("seeker@example.com").passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .seekerLatitude(12.9716).seekerLongitude(77.5946).seekerRadiusKm(20)
                .seekerLocationConfigured(true)
                .build();
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.STUDENT)
                .workLabel("IISc").workLat(12.9910).workLng(77.5710)
                .build();

        UUID hostId = UUID.randomUUID();
        User host = User.builder()
                .id(hostId).email("host@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        Profile hostProfile = Profile.builder()
                .userId(hostId).user(host).name("Host").age((short) 26)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .build();

        Listing nearCommute = listing(UUID.randomUUID(), host, "Near commute",
                12.9915, 77.5715, 15000);
        Listing nearSearch = listing(UUID.randomUUID(), host, "Near search center",
                12.9720, 77.5946, 16000);

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(userLocationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(listingRepository.findAll(any(Specification.class), any(Sort.class)))
                .thenReturn(List.of(nearSearch, nearCommute));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(hostProfile));

        ListingSearchCriteria criteria = new ListingSearchCriteria();
        criteria.setCity("Bengaluru");
        criteria.setUseMyLocation(false);

        PageResponse<ListingResponse> page = listingService.search(
                criteria, "seeker@example.com", PageRequest.of(0, 10), "distance", "asc");

        assertEquals(nearCommute.getId(), page.getContent().get(0).getId());
        assertEquals(nearSearch.getId(), page.getContent().get(1).getId());
        assertNotNull(page.getContent().get(0).getCommuteDistanceKm());
        assertTrue(page.getContent().get(0).getCommuteDistanceKm()
                < page.getContent().get(1).getCommuteDistanceKm());
    }

    @Test
    void updatingOrRemovingCommuteAnchorRecalculatesListingOrderAndDistances() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId).email("seeker@example.com").passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .seekerLatitude(12.9716).seekerLongitude(77.5946).seekerRadiusKm(20)
                .seekerLocationConfigured(true)
                .build();
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.STUDENT)
                .workLabel("IISc").workLat(12.9910).workLng(77.5710)
                .build();

        UUID hostId = UUID.randomUUID();
        User host = User.builder()
                .id(hostId).email("host@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        Profile hostProfile = Profile.builder()
                .userId(hostId).user(host).name("Host").age((short) 26)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .build();

        Listing nearCommute = listing(UUID.randomUUID(), host, "Near commute",
                12.9915, 77.5715, 15000);
        Listing nearSearch = listing(UUID.randomUUID(), host, "Near search",
                12.9720, 77.5946, 16000);

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(userLocationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(listingRepository.findAll(any(Specification.class), any(Sort.class)))
                .thenReturn(List.of(nearSearch, nearCommute));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(hostProfile));

        // 1. Anchor near commute room => commute room ranks first.
        PageResponse<ListingResponse> initial = listingService.search(
                new ListingSearchCriteria(), "seeker@example.com",
                PageRequest.of(0, 10), "distance", "asc");
        assertEquals(nearCommute.getId(), initial.getContent().get(0).getId());
        assertNotNull(initial.getContent().get(0).getCommuteDistanceKm());
        assertTrue(initial.getContent().get(0).getCommuteDistanceKm() < 1.0);
        assertTrue(initial.getContent().get(1).getCommuteDistanceKm() > 2.0);

        // 2. Move anchor near the search-center room => order flips and distances recalculate.
        seekerProfile.setWorkLabel("MG Road");
        seekerProfile.setWorkLat(12.9718);
        seekerProfile.setWorkLng(77.5944);

        PageResponse<ListingResponse> updated = listingService.search(
                new ListingSearchCriteria(), "seeker@example.com",
                PageRequest.of(0, 10), "distance", "asc");
        assertEquals(nearSearch.getId(), updated.getContent().get(0).getId());
        assertTrue(updated.getContent().get(0).getCommuteDistanceKm() < 1.0);
        assertTrue(updated.getContent().get(1).getCommuteDistanceKm() > 2.0);

        // 3. Remove anchor => commute distances disappear and search-center ordering returns.
        seekerProfile.setWorkLabel(null);
        seekerProfile.setWorkLat(null);
        seekerProfile.setWorkLng(null);

        PageResponse<ListingResponse> removed = listingService.search(
                new ListingSearchCriteria(), "seeker@example.com",
                PageRequest.of(0, 10), "distance", "asc");
        assertEquals(nearSearch.getId(), removed.getContent().get(0).getId());
        assertNull(removed.getContent().get(0).getCommuteDistanceKm());
        assertNull(removed.getContent().get(1).getCommuteDistanceKm());
        assertNotNull(removed.getContent().get(0).getDistanceKm());
    }

    private static double round1(Double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private static Listing listing(UUID id, User owner, String title, double lat, double lng, int rent) {
        return Listing.builder()
                .id(id)
                .owner(owner)
                .title(title)
                .city("Bengaluru")
                .locality("Central")
                .lat(lat)
                .lng(lng)
                .rentPerPerson(rent)
                .roomType(RoomType.PRIVATE_ROOM)
                .availableFrom(LocalDate.now().plusDays(5))
                .status(ListingStatus.ACTIVE)
                .build();
    }
}
