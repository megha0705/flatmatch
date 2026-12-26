package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.MatchFactorResponse;
import flatmatch.flatmate_finder.dto.MatchResponse;
import flatmatch.flatmate_finder.dto.PageResponse;
import flatmatch.flatmate_finder.entity.Listing;
import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.Profile;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.*;
import flatmatch.flatmate_finder.matching.*;
import flatmatch.flatmate_finder.repository.*;
import flatmatch.flatmate_finder.util.CommuteUtils;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CommuteMatchServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private ProfileRepository profileRepository;
    @Mock private PreferencesRepository preferencesRepository;
    @Mock private ListingRepository listingRepository;
    @Mock private MatchEvaluator matchEvaluator;

    @InjectMocks private MatchService matchService;

    @Test
    void passesBothCommuteDistancesAndReturnsCommuteFactorAndCommuteListingDistance() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId).email("seeker@example.com").passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .seekerLatitude(12.9716).seekerLongitude(77.5946).seekerRadiusKm(10)
                .seekerLocationConfigured(true)
                .build();
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .workLabel("Seeker office").workLat(12.9400).workLng(77.6000)
                .build();
        Preferences seekerPrefs = basePrefs(seekerId, seeker, LookingFor.NEED_ROOM);

        UUID hostId = UUID.randomUUID();
        User host = User.builder()
                .id(hostId).email("host@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        Profile hostProfile = Profile.builder()
                .userId(hostId).user(host).name("Host").age((short) 26)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .workLabel("Host office").workLat(12.9780).workLng(77.6030)
                .build();
        Preferences hostPrefs = basePrefs(hostId, host, LookingFor.HAVE_ROOM);

        Listing listing = listing(UUID.randomUUID(), host, "Commute room",
                12.9800, 77.6050, 15000);

        FactorResult commuteFactor = FactorResult.of(
                "commute", "Commute", 0.625, 15.0, FactorTone.NEUTRAL,
                "Your commute locations are reasonably close to this room");
        MatchResult result = MatchResult.builder()
                .eligible(true).score(84).band(MatchBand.GREAT)
                .factors(List.of(commuteFactor))
                .highlights(List.of()).warnings(List.of()).build();

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(preferencesRepository.findById(seekerId)).thenReturn(Optional.of(seekerPrefs));
        when(preferencesRepository.findHostCandidates(eq(seekerId), anyInt(), anyInt(), anyInt()))
                .thenReturn(List.of(hostPrefs));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(hostProfile));
        when(listingRepository.findMatchingListingsInBox(
                anyCollection(), anyInt(), anyInt(), eq(ListingStatus.ACTIVE),
                anyDouble(), anyDouble(), anyDouble(), anyDouble(), anyBoolean()))
                .thenReturn(List.of(listing));
        when(matchEvaluator.evaluate(any(), any(), any(), any(), any(MatchContext.class)))
                .thenReturn(result);

        PageResponse<MatchResponse> matches = matchService.findMatches("seeker@example.com", 0, 20);
        assertEquals(1, matches.getTotalElements());

        ArgumentCaptor<MatchContext> contextCaptor = ArgumentCaptor.forClass(MatchContext.class);
        verify(matchEvaluator).evaluate(any(), any(), any(), any(), contextCaptor.capture());
        MatchContext context = contextCaptor.getValue();
        Double expectedSeeker = CommuteUtils.straightLineDistanceKm(
                12.94, 77.60, 12.98, 77.605);
        Double expectedHost = CommuteUtils.straightLineDistanceKm(
                12.978, 77.603, 12.98, 77.605);
        assertEquals(expectedSeeker, context.seekerToListingDistanceKm(), 1e-6);
        assertEquals(expectedHost, context.hostToListingDistanceKm(), 1e-6);

        MatchResponse response = matches.getContent().get(0);
        assertEquals(84, response.getScore());
        MatchFactorResponse factor = response.getFactors().get(0);
        assertEquals("commute", factor.getKey());
        assertEquals("Commute", factor.getLabel());
        assertEquals(63, factor.getPercent());
        assertEquals("Your commute locations are reasonably close to this room", factor.getReason());
        assertNotNull(response.getListings().get(0).getDistanceKm());
        double expectedRounded = Math.round(expectedSeeker * 10.0) / 10.0;
        assertEquals(expectedRounded, response.getListings().get(0).getDistanceKm());
    }

    @Test
    void usesLegacyEvaluationPathWhenNeitherPersonHasCommuteAnchor() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId).email("seeker@example.com").passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .seekerLatitude(12.9716).seekerLongitude(77.5946).seekerRadiusKm(10)
                .seekerLocationConfigured(true)
                .build();
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .build();
        Preferences seekerPrefs = basePrefs(seekerId, seeker, LookingFor.NEED_ROOM);

        UUID hostId = UUID.randomUUID();
        User host = User.builder()
                .id(hostId).email("host@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        Profile hostProfile = Profile.builder()
                .userId(hostId).user(host).name("Host").age((short) 26)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .build();
        Preferences hostPrefs = basePrefs(hostId, host, LookingFor.HAVE_ROOM);
        Listing listing = listing(UUID.randomUUID(), host, "No commute room",
                12.9800, 77.6050, 15000);

        MatchResult result = MatchResult.builder()
                .eligible(true).score(77).band(MatchBand.GOOD)
                .factors(List.of()).highlights(List.of()).warnings(List.of()).build();

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(preferencesRepository.findById(seekerId)).thenReturn(Optional.of(seekerPrefs));
        when(preferencesRepository.findHostCandidates(eq(seekerId), anyInt(), anyInt(), anyInt()))
                .thenReturn(List.of(hostPrefs));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(hostProfile));
        when(listingRepository.findMatchingListingsInBox(
                anyCollection(), anyInt(), anyInt(), eq(ListingStatus.ACTIVE),
                anyDouble(), anyDouble(), anyDouble(), anyDouble(), anyBoolean()))
                .thenReturn(List.of(listing));
        when(matchEvaluator.evaluate(any(), any(), any(), any())).thenReturn(result);

        PageResponse<MatchResponse> matches = matchService.findMatches("seeker@example.com", 0, 20);

        assertEquals(77, matches.getContent().get(0).getScore());
        verify(matchEvaluator).evaluate(any(), any(), any(), any());
        verify(matchEvaluator, never()).evaluate(any(), any(), any(), any(), any(MatchContext.class));
        Double expectedSearch = CommuteUtils.straightLineDistanceKm(
                12.9716, 77.5946, 12.98, 77.605);
        assertEquals(Math.round(expectedSearch * 10.0) / 10.0,
                matches.getContent().get(0).getListings().get(0).getDistanceKm());
    }

    @Test
    void onlyOneUserHasCommuteLocationPassesPartialContextAndKeepsScore() {
        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId).email("seeker@example.com").passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .seekerLatitude(12.9716).seekerLongitude(77.5946).seekerRadiusKm(10)
                .seekerLocationConfigured(true)
                .build();
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .workLabel("Seeker office").workLat(12.9500).workLng(77.6000)
                .build();
        Preferences seekerPrefs = basePrefs(seekerId, seeker, LookingFor.NEED_ROOM);

        UUID hostId = UUID.randomUUID();
        User host = User.builder()
                .id(hostId).email("host@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        // Host has no commute anchor.
        Profile hostProfile = Profile.builder()
                .userId(hostId).user(host).name("Host").age((short) 26)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .build();
        Preferences hostPrefs = basePrefs(hostId, host, LookingFor.HAVE_ROOM);
        Listing listing = listing(UUID.randomUUID(), host, "One anchor room",
                12.9800, 77.6050, 15000);

        MatchResult result = MatchResult.builder()
                .eligible(true).score(85).band(MatchBand.GREAT)
                .factors(List.of()).highlights(List.of()).warnings(List.of()).build();

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(preferencesRepository.findById(seekerId)).thenReturn(Optional.of(seekerPrefs));
        when(preferencesRepository.findHostCandidates(eq(seekerId), anyInt(), anyInt(), anyInt()))
                .thenReturn(List.of(hostPrefs));
        when(profileRepository.findAllById(anyCollection())).thenReturn(List.of(hostProfile));
        when(listingRepository.findMatchingListingsInBox(
                anyCollection(), anyInt(), anyInt(), eq(ListingStatus.ACTIVE),
                anyDouble(), anyDouble(), anyDouble(), anyDouble(), anyBoolean()))
                .thenReturn(List.of(listing));
        when(matchEvaluator.evaluate(any(), any(), any(), any(), any(MatchContext.class)))
                .thenReturn(result);

        PageResponse<MatchResponse> matches = matchService.findMatches("seeker@example.com", 0, 20);

        ArgumentCaptor<MatchContext> contextCaptor = ArgumentCaptor.forClass(MatchContext.class);
        verify(matchEvaluator).evaluate(any(), any(), any(), any(), contextCaptor.capture());
        assertNotNull(contextCaptor.getValue().seekerToListingDistanceKm());
        assertNull(contextCaptor.getValue().hostToListingDistanceKm());
        assertEquals(85, matches.getContent().get(0).getScore());
    }

    @Test
    void closerCommuteCombinedScoreRanksHigherWithRealEvaluator() {
        MatchingProperties props = new MatchingProperties();
        MatchEvaluator evaluator = new MatchEvaluator(
                List.of(new CommuteScoringStrategy(props)), props);
        MatchService service = new MatchService(
                userRepository, profileRepository, preferencesRepository, listingRepository, evaluator);

        UUID seekerId = UUID.randomUUID();
        User seeker = User.builder()
                .id(seekerId).email("seeker@example.com").passwordHash("hash")
                .lookingFor(LookingFor.NEED_ROOM)
                .build();
        Profile seekerProfile = Profile.builder()
                .userId(seekerId).user(seeker).name("Seeker").age((short) 24)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .workLabel("College").workLat(12.9716).workLng(77.5946)
                .build();
        Preferences seekerPrefs = basePrefs(seekerId, seeker, LookingFor.NEED_ROOM);

        UUID nearHostId = UUID.randomUUID();
        User nearHost = User.builder()
                .id(nearHostId).email("near@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        Profile nearHostProfile = Profile.builder()
                .userId(nearHostId).user(nearHost).name("Near Host").age((short) 25)
                .gender(Gender.FEMALE).city("Bengaluru").occupation(Occupation.WORKING)
                .workLat(12.9720).workLng(77.5950)
                .build();
        Preferences nearHostPrefs = basePrefs(nearHostId, nearHost, LookingFor.HAVE_ROOM);

        UUID farHostId = UUID.randomUUID();
        User farHost = User.builder()
                .id(farHostId).email("far@example.com").passwordHash("hash")
                .emailVerified(true).lookingFor(LookingFor.HAVE_ROOM).build();
        Profile farHostProfile = Profile.builder()
                .userId(farHostId).user(farHost).name("Far Host").age((short) 28)
                .gender(Gender.FEMALE).city("Delhi NCR").occupation(Occupation.WORKING)
                .workLat(28.6139).workLng(77.2090)
                .build();
        Preferences farHostPrefs = basePrefs(farHostId, farHost, LookingFor.HAVE_ROOM);

        Listing nearListing = listing(UUID.randomUUID(), nearHost, "Near room",
                12.9718, 77.5948, 15000);
        Listing farListing = listing(UUID.randomUUID(), farHost, "Far room",
                28.6139, 77.2090, 15000);

        when(userRepository.findByEmailIgnoreCase("seeker@example.com")).thenReturn(Optional.of(seeker));
        when(profileRepository.findById(seekerId)).thenReturn(Optional.of(seekerProfile));
        when(preferencesRepository.findById(seekerId)).thenReturn(Optional.of(seekerPrefs));
        // Put the far host first so ordering must come from commute score.
        when(preferencesRepository.findHostCandidates(eq(seekerId), anyInt(), anyInt(), anyInt()))
                .thenReturn(List.of(farHostPrefs, nearHostPrefs));
        when(profileRepository.findAllById(anyCollection()))
                .thenReturn(List.of(farHostProfile, nearHostProfile));
        when(listingRepository.findMatchingListings(
                anyCollection(), anyInt(), anyInt(), eq(ListingStatus.ACTIVE)))
                .thenReturn(List.of(farListing, nearListing));

        PageResponse<MatchResponse> matches = service.findMatches("seeker@example.com", 0, 20);

        assertEquals(2, matches.getTotalElements());
        assertEquals(nearHostId, matches.getContent().get(0).getUserId());
        assertEquals(farHostId, matches.getContent().get(1).getUserId());
        assertTrue(matches.getContent().get(0).getScore() > matches.getContent().get(1).getScore());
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
