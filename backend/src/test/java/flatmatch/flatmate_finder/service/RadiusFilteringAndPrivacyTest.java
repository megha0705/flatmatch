package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.ListingResponse;
import flatmatch.flatmate_finder.dto.ListingSearchCriteria;
import flatmatch.flatmate_finder.dto.MatchResponse;
import flatmatch.flatmate_finder.dto.PageResponse;
import flatmatch.flatmate_finder.entity.Listing;
import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.Profile;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.*;
import flatmatch.flatmate_finder.matching.MatchEvaluator;
import flatmatch.flatmate_finder.matching.MatchResult;
import flatmatch.flatmate_finder.repository.*;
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
class RadiusFilteringAndPrivacyTest {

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
    private PreferencesRepository preferencesRepository;
    @Mock
    private MatchEvaluator matchEvaluator;

    @InjectMocks
    private ListingService listingService;

    @InjectMocks
    private MatchService matchService;

    @Test
    void searchFiltersBoundingBoxCornerWithHaversineBeforePaginationAndHidesExactPin() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId)
                .email("seeker@example.com")
                .passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .latitude(12.9716)
                .longitude(77.5946)
                .radiusKm(5)
                .locationConfigured(true)
                .build();

        UUID hostId = UUID.randomUUID();
        User host = User.builder().id(hostId).email("host@example.com").passwordHash("hash").emailVerified(true).build();
        Profile hostProfile = Profile.builder().userId(hostId).user(host).name("Host").age((short) 25).gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING).build();

        // Inside 5 km circle (~1.7 km away)
        Listing inside1 = listing(UUID.randomUUID(), host, "Inside 1", 12.9850, 77.6020, 15000);
        Listing inside2 = listing(UUID.randomUUID(), host, "Inside 2", 12.9600, 77.5850, 16000);
        // Inside 5 km bounding box corner (~6.3 km away -> MUST be excluded by Haversine!)
        Listing boxCornerOutside = listing(UUID.randomUUID(), host, "Corner Outside", 13.0150, 77.6380, 14000);

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(listingRepository.findAll(any(Specification.class), any(Sort.class)))
                .thenReturn(List.of(inside1, boxCornerOutside, inside2));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(hostProfile));

        // Page size 1 -> page 0 should have 1 item and totalElements = 2 (not 3!)
        PageResponse<ListingResponse> page0 = listingService.search(
                new ListingSearchCriteria(),
                "seeker@example.com",
                PageRequest.of(0, 1, Sort.by("createdAt").descending()),
                "newest",
                "desc"
        );

        assertEquals(2, page0.getTotalElements());
        assertEquals(2, page0.getTotalPages());
        assertEquals(1, page0.getContent().size());

        ListingResponse first = page0.getContent().get(0);
        assertEquals(inside1.getId(), first.getId());
        assertFalse(first.isOwnedByMe());
        assertNotNull(first.getDistanceKm());
        assertTrue(first.getDistanceKm() <= 5.0);
        // Exact pin must never be returned to other users
        assertTrue(first.getLat() != inside1.getLat() || first.getLng() != inside1.getLng());
    }

    @Test
    void matchServiceEnforcesSeekerRadiusFilter() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId)
                .email("seeker@example.com")
                .passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .latitude(12.9716)
                .longitude(77.5946)
                .radiusKm(5)
                .locationConfigured(true)
                .build();
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING).build();
        Preferences seekerPrefs = basePrefs(seekerId, seeker, LookingFor.NEED_ROOM);

        UUID nearHostId = UUID.randomUUID();
        User nearHost = User.builder().id(nearHostId).email("near@example.com").passwordHash("hash").emailVerified(true).build();
        Profile nearProfile = Profile.builder().userId(nearHostId).user(nearHost).name("Near Host").age((short) 25).gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING).build();
        Preferences nearPrefs = basePrefs(nearHostId, nearHost, LookingFor.HAVE_ROOM);

        UUID cornerHostId = UUID.randomUUID();
        User cornerHost = User.builder().id(cornerHostId).email("far@example.com").passwordHash("hash").emailVerified(true).build();
        Profile cornerProfile = Profile.builder().userId(cornerHostId).user(cornerHost).name("Corner Host").age((short) 26).gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING).build();
        Preferences cornerPrefs = basePrefs(cornerHostId, cornerHost, LookingFor.HAVE_ROOM);

        Listing nearListing = listing(UUID.randomUUID(), nearHost, "Near Room", 12.9800, 77.6050, 15000);
        // Inside bounding box, outside 5 km Haversine circle (~6.3 km away)
        Listing cornerListing = listing(UUID.randomUUID(), cornerHost, "Corner Room", 13.0150, 77.6380, 15000);

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(preferencesRepository.findById(seekerId)).thenReturn(Optional.of(seekerPrefs));
        when(preferencesRepository.findHostCandidates(eq(seekerId), anyInt(), anyInt(), anyInt()))
                .thenReturn(List.of(nearPrefs, cornerPrefs));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(nearProfile, cornerProfile));
        when(listingRepository.findMatchingListingsInBox(
                anyCollection(), anyInt(), anyInt(), eq(ListingStatus.ACTIVE),
                anyDouble(), anyDouble(), anyDouble(), anyDouble(), anyBoolean()))
                .thenReturn(List.of(nearListing, cornerListing));
        when(matchEvaluator.evaluate(any(), any(), any(), any()))
                .thenReturn(MatchResult.builder()
                        .eligible(true)
                        .score(88)
                        .band(flatmatch.flatmate_finder.matching.MatchBand.GREAT)
                        .factors(List.of())
                        .highlights(List.of())
                        .warnings(List.of())
                        .build());

        PageResponse<MatchResponse> matches = matchService.findMatches("seeker@example.com", 0, 20);

        assertEquals(1, matches.getTotalElements());
        assertEquals(1, matches.getContent().size());
        assertEquals(nearHostId, matches.getContent().get(0).getUserId());
        assertNotNull(matches.getContent().get(0).getListings().get(0).getDistanceKm());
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

    private static Preferences basePrefs(UUID id, User user, LookingFor lookingFor) {
        return Preferences.builder()
                .userId(id)
                .user(user)
                .lookingFor(lookingFor)
                .sleepSchedule(SleepSchedule.NORMAL)
                .cleanliness((short) 4)
                .noiseLevel((short) 3)
                .diet(Diet.NO_PREFERENCE)
                .smoking(SubstanceUse.NO)
                .drinking(SubstanceUse.NO)
                .guests(GuestPolicy.SOMETIMES)
                .workMode(WorkMode.HYBRID)
                .budgetMin(10000)
                .budgetMax(25000)
                .genderPreference(GenderPreference.ANY)
                .build();
    }
}
