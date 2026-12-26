package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.PageResponse;
import flatmatch.flatmate_finder.dto.RequestResponse;
import flatmatch.flatmate_finder.dto.SendRequest;
import flatmatch.flatmate_finder.entity.Listing;
import flatmatch.flatmate_finder.entity.MatchRequest;
import flatmatch.flatmate_finder.entity.Profile;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.ListingStatus;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.entity.enums.Occupation;
import flatmatch.flatmate_finder.entity.enums.RequestStatus;
import flatmatch.flatmate_finder.repository.BlockRepository;
import flatmatch.flatmate_finder.repository.ListingRepository;
import flatmatch.flatmate_finder.repository.MatchRequestRepository;
import flatmatch.flatmate_finder.repository.ProfileRepository;
import flatmatch.flatmate_finder.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RequestServiceTest {

    private static final String SEEKER_EMAIL = "seeker@example.com";
    private static final String HOST_EMAIL = "host@example.com";
    private static final String OTHER_EMAIL = "other@example.com";

    @Mock
    private MatchRequestRepository matchRequestRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ListingRepository listingRepository;
    @Mock
    private BlockRepository blockRepository;
    @Mock
    private ProfileRepository profileRepository;
    @Mock
    private UserLocationResolver locationResolver;

    @InjectMocks
    private RequestService requestService;

    // ---------- send ----------

    @Test
    void sendCreatesPendingRequestForListingOwner() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        seeker.setEmailVerified(true);
        Profile seekerProfile = Profile.builder()
                .userId(seeker.getId())
                .name("Asha Rao")
                .age((short) 26)
                .occupation(Occupation.WORKING)
                .photoUrl("https://example.com/asha.jpg")
                .build();
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        Instant now = Instant.parse("2026-12-26T10:00:00Z");

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findById(host.getId())).thenReturn(Optional.of(host));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(false);
        when(matchRequestRepository.existsForParticipantsAndListingWithStatus(
                seeker.getId(), host.getId(), listing.getId(), RequestStatus.PENDING)).thenReturn(false);
        when(matchRequestRepository.saveAndFlush(any(MatchRequest.class))).thenAnswer(invocation -> {
            MatchRequest saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            saved.setCreatedAt(now);
            saved.setUpdatedAt(now);
            return saved;
        });
        when(profileRepository.findById(seeker.getId())).thenReturn(Optional.of(seekerProfile));

        RequestResponse response = requestService.send(
                SEEKER_EMAIL, new SendRequest(listing.getId(), "  Hi, is this room available?  "));

        assertEquals(seeker.getId(), response.getSenderId());
        assertEquals("Asha Rao", response.getSenderName());
        assertEquals("https://example.com/asha.jpg", response.getSenderPhotoUrl());
        assertEquals((short) 26, response.getSenderAge());
        assertEquals(Occupation.WORKING, response.getSenderOccupation());
        assertTrue(response.isSenderEmailVerified());
        assertEquals(listing.getTitle(), response.getListingTitle());
        assertEquals(host.getId(), response.getReceiverId());
        assertEquals(listing.getId(), response.getListingId());
        assertEquals("Hi, is this room available?", response.getMessage());
        assertEquals(RequestStatus.PENDING, response.getStatus());
        assertEquals(now, response.getCreatedAt());
        assertEquals(now, response.getUpdatedAt());
        assertNull(response.getRespondedAt());

        ArgumentCaptor<MatchRequest> captor = ArgumentCaptor.forClass(MatchRequest.class);
        verify(matchRequestRepository).saveAndFlush(captor.capture());
        MatchRequest saved = captor.getValue();
        assertEquals(seeker.getId(), saved.getFromUser().getId());
        assertEquals(host.getId(), saved.getToUser().getId());
        assertEquals(listing.getId(), saved.getListing().getId());
        assertEquals(RequestStatus.PENDING, saved.getStatus());
        assertEquals("Hi, is this room available?", saved.getIntroMessage());
    }

    @Test
    void sendRejectsDuplicatePendingRequest() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findById(host.getId())).thenReturn(Optional.of(host));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(false);
        when(matchRequestRepository.existsForParticipantsAndListingWithStatus(
                seeker.getId(), host.getId(), listing.getId(), RequestStatus.PENDING)).thenReturn(true);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.send(SEEKER_EMAIL, new SendRequest(listing.getId(), "Hi")));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());
    }

    @Test
    void sendMapsConcurrentDuplicateIntegrityFailureToConflict() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findById(host.getId())).thenReturn(Optional.of(host));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(false);
        when(matchRequestRepository.existsForParticipantsAndListingWithStatus(
                seeker.getId(), host.getId(), listing.getId(), RequestStatus.PENDING)).thenReturn(false);
        when(matchRequestRepository.saveAndFlush(any(MatchRequest.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate pending request"));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.send(SEEKER_EMAIL, new SendRequest(listing.getId(), "Hi")));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void sendRejectsSelfRequest() {
        User host = user(HOST_EMAIL, LookingFor.NEED_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);

        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(locationResolver.effectiveLookingFor(host)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findById(host.getId())).thenReturn(Optional.of(host));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.send(HOST_EMAIL, new SendRequest(listing.getId(), "Hi")));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verifyNoInteractions(blockRepository, matchRequestRepository);
    }

    @Test
    void sendRejectsRequestAcrossBlock() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findById(host.getId())).thenReturn(Optional.of(host));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(true);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.send(SEEKER_EMAIL, new SendRequest(listing.getId(), "Hi")));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());
    }

    @Test
    void sendRejectsInactiveOrUnavailableListing() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing filled = listing(host, ListingStatus.FILLED, (short) 1);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findById(filled.getId())).thenReturn(Optional.of(filled));
        when(userRepository.findById(host.getId())).thenReturn(Optional.of(host));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(false);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.send(SEEKER_EMAIL, new SendRequest(filled.getId(), "Hi")));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());
    }

    @Test
    void sendRejectsListingWithNoAvailableSpots() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing full = listing(host, ListingStatus.ACTIVE, (short) 0);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findById(full.getId())).thenReturn(Optional.of(full));
        when(userRepository.findById(host.getId())).thenReturn(Optional.of(host));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(false);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.send(SEEKER_EMAIL, new SendRequest(full.getId(), "Hi")));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());
    }

    @Test
    void sendRejectsNonSeekerMode() {
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);

        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(locationResolver.effectiveLookingFor(host)).thenReturn(LookingFor.HAVE_ROOM);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.send(HOST_EMAIL, new SendRequest(UUID.randomUUID(), "Hi")));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verifyNoInteractions(listingRepository, matchRequestRepository);
    }

    @Test
    void sendRejectsMissingListingAndMissingHost() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        UUID listingId = UUID.randomUUID();

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);
        when(listingRepository.findById(listingId)).thenReturn(Optional.empty());

        ResponseStatusException missingListing = assertThrows(ResponseStatusException.class,
                () -> requestService.send(SEEKER_EMAIL, new SendRequest(listingId, "Hi")));
        assertEquals(HttpStatus.NOT_FOUND, missingListing.getStatusCode());

        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findById(host.getId())).thenReturn(Optional.empty());

        ResponseStatusException missingHost = assertThrows(ResponseStatusException.class,
                () -> requestService.send(SEEKER_EMAIL, new SendRequest(listing.getId(), "Hi")));
        assertEquals(HttpStatus.NOT_FOUND, missingHost.getStatusCode());
    }

    @Test
    void sendRequiresAuthenticationAndListingId() {
        ResponseStatusException unauthenticated = assertThrows(ResponseStatusException.class,
                () -> requestService.send("  ", new SendRequest(UUID.randomUUID(), "Hi")));
        assertEquals(HttpStatus.UNAUTHORIZED, unauthenticated.getStatusCode());
        verifyNoInteractions(userRepository, listingRepository, matchRequestRepository);

        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);

        ResponseStatusException missingListingId = assertThrows(ResponseStatusException.class,
                () -> requestService.send(SEEKER_EMAIL, new SendRequest(null, "Hi")));
        assertEquals(HttpStatus.BAD_REQUEST, missingListingId.getStatusCode());
    }

    // ---------- accept / decline ----------

    @Test
    void acceptMarksPendingRequestAsAcceptedForRecipient() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 2);
        MatchRequest request = request(seeker, host, listing, RequestStatus.PENDING);

        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(matchRequestRepository.findById(request.getId())).thenReturn(Optional.of(request));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(false);
        when(matchRequestRepository.saveAndFlush(request)).thenAnswer(invocation -> invocation.getArgument(0));

        RequestResponse response = requestService.accept(HOST_EMAIL, request.getId());

        assertEquals(RequestStatus.ACCEPTED, response.getStatus());
        assertEquals(RequestStatus.ACCEPTED, request.getStatus());
        assertNotNull(request.getRespondedAt());
        assertNotNull(response.getRespondedAt());
        verify(matchRequestRepository).saveAndFlush(request);
    }

    @Test
    void acceptRejectsNonRecipientAndMissingRequest() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        MatchRequest request = request(seeker, host, listing, RequestStatus.PENDING);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(matchRequestRepository.findById(request.getId())).thenReturn(Optional.of(request));

        ResponseStatusException notRecipient = assertThrows(ResponseStatusException.class,
                () -> requestService.accept(SEEKER_EMAIL, request.getId()));
        assertEquals(HttpStatus.FORBIDDEN, notRecipient.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());

        UUID unknownId = UUID.randomUUID();
        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(matchRequestRepository.findById(unknownId)).thenReturn(Optional.empty());

        ResponseStatusException missing = assertThrows(ResponseStatusException.class,
                () -> requestService.accept(HOST_EMAIL, unknownId));
        assertEquals(HttpStatus.NOT_FOUND, missing.getStatusCode());
    }

    @Test
    void acceptRejectsNonPendingRequest() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        MatchRequest request = request(seeker, host, listing, RequestStatus.DECLINED);

        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(matchRequestRepository.findById(request.getId())).thenReturn(Optional.of(request));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.accept(HOST_EMAIL, request.getId()));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());
    }

    @Test
    void acceptRejectsBlockedUsersAndUnavailableListing() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        MatchRequest blockedRequest = request(seeker, host, listing, RequestStatus.PENDING);

        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(matchRequestRepository.findById(blockedRequest.getId())).thenReturn(Optional.of(blockedRequest));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(true);

        ResponseStatusException blocked = assertThrows(ResponseStatusException.class,
                () -> requestService.accept(HOST_EMAIL, blockedRequest.getId()));
        assertEquals(HttpStatus.FORBIDDEN, blocked.getStatusCode());

        MatchRequest unavailableRequest = request(seeker, host, listing, RequestStatus.PENDING);
        listing.setStatus(ListingStatus.PAUSED);
        when(matchRequestRepository.findById(unavailableRequest.getId())).thenReturn(Optional.of(unavailableRequest));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(false);

        ResponseStatusException unavailable = assertThrows(ResponseStatusException.class,
                () -> requestService.accept(HOST_EMAIL, unavailableRequest.getId()));
        assertEquals(HttpStatus.CONFLICT, unavailable.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());
    }

    @Test
    void acceptRejectsListingOwnedBySomeoneElse() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        User other = user(OTHER_EMAIL, LookingFor.HAVE_ROOM);
        Listing otherListing = listing(other, ListingStatus.ACTIVE, (short) 1);
        MatchRequest request = request(seeker, host, otherListing, RequestStatus.PENDING);

        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(matchRequestRepository.findById(request.getId())).thenReturn(Optional.of(request));
        when(blockRepository.existsBetween(seeker.getId(), host.getId())).thenReturn(false);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.accept(HOST_EMAIL, request.getId()));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());
    }

    @Test
    void declineMarksPendingRequestAsDeclinedForRecipient() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.FILLED, (short) 0);
        MatchRequest request = request(seeker, host, listing, RequestStatus.PENDING);

        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(matchRequestRepository.findById(request.getId())).thenReturn(Optional.of(request));
        when(matchRequestRepository.saveAndFlush(request)).thenAnswer(invocation -> invocation.getArgument(0));

        RequestResponse response = requestService.decline(HOST_EMAIL, request.getId());

        assertEquals(RequestStatus.DECLINED, response.getStatus());
        assertEquals(RequestStatus.DECLINED, request.getStatus());
        assertNotNull(request.getRespondedAt());
        assertNotNull(response.getRespondedAt());
    }

    @Test
    void declineRejectsNonRecipientAndNonPendingRequest() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        User other = user(OTHER_EMAIL, LookingFor.NEED_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        MatchRequest pending = request(seeker, host, listing, RequestStatus.PENDING);

        when(userRepository.findByEmailIgnoreCase(OTHER_EMAIL)).thenReturn(Optional.of(other));
        when(matchRequestRepository.findById(pending.getId())).thenReturn(Optional.of(pending));

        ResponseStatusException notRecipient = assertThrows(ResponseStatusException.class,
                () -> requestService.decline(OTHER_EMAIL, pending.getId()));
        assertEquals(HttpStatus.FORBIDDEN, notRecipient.getStatusCode());

        MatchRequest accepted = request(seeker, host, listing, RequestStatus.ACCEPTED);
        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(matchRequestRepository.findById(accepted.getId())).thenReturn(Optional.of(accepted));

        ResponseStatusException notPending = assertThrows(ResponseStatusException.class,
                () -> requestService.decline(HOST_EMAIL, accepted.getId()));
        assertEquals(HttpStatus.CONFLICT, notPending.getStatusCode());
        verify(matchRequestRepository, never()).saveAndFlush(any());
    }

    // ---------- incoming / outgoing ----------

    @Test
    void incomingReturnsRequestsReceivedByAuthenticatedUser() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        MatchRequest incoming = request(seeker, host, listing, RequestStatus.PENDING);
        Profile seekerProfile = Profile.builder()
                .userId(seeker.getId())
                .name("Asha Rao")
                .age((short) 26)
                .occupation(Occupation.WORKING)
                .build();
        PageRequest pageable = PageRequest.of(0, 20);

        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(locationResolver.effectiveLookingFor(host)).thenReturn(LookingFor.HAVE_ROOM);
        when(matchRequestRepository.findIncoming(host.getId(), pageable))
                .thenReturn(new PageImpl<>(List.of(incoming), pageable, 1));
        when(profileRepository.findAllById(Set.of(seeker.getId())))
                .thenReturn(List.of(seekerProfile));

        PageResponse<RequestResponse> response = requestService.incoming(HOST_EMAIL, 0, 20);

        assertEquals(1, response.getContent().size());
        RequestResponse item = response.getContent().get(0);
        assertEquals(incoming.getId(), item.getId());
        assertEquals(seeker.getId(), item.getSenderId());
        assertEquals("Asha Rao", item.getSenderName());
        assertEquals("Sunny room near metro", item.getListingTitle());
        assertEquals(Occupation.WORKING, item.getSenderOccupation());
        assertEquals(host.getId(), item.getReceiverId());
        assertEquals(0, response.getPage());
        assertEquals(20, response.getSize());
        assertEquals(1, response.getTotalElements());
    }

    @Test
    void incomingRejectsNonHostUser() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(locationResolver.effectiveLookingFor(seeker)).thenReturn(LookingFor.NEED_ROOM);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.incoming(SEEKER_EMAIL, 0, 20));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(matchRequestRepository, never()).findIncoming(any(), any());
    }

    @Test
    void outgoingReturnsRequestsSentByAuthenticatedUserAndClampsPaging() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        MatchRequest outgoing = request(seeker, host, listing, RequestStatus.PENDING);
        PageRequest clamped = PageRequest.of(0, 50);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(matchRequestRepository.findOutgoing(eq(seeker.getId()), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(outgoing), clamped, 1));

        PageResponse<RequestResponse> response = requestService.outgoing(SEEKER_EMAIL, -3, 500);

        assertEquals(1, response.getContent().size());
        assertEquals(outgoing.getId(), response.getContent().get(0).getId());
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(matchRequestRepository).findOutgoing(eq(seeker.getId()), captor.capture());
        assertEquals(0, captor.getValue().getPageNumber());
        assertEquals(50, captor.getValue().getPageSize());
    }

    @Test
    void listsRequireAuthenticatedUser() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> requestService.incoming("", 0, 20));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
        verifyNoInteractions(matchRequestRepository);
    }

    // ---------- chat gate ----------

    @Test
    void chatRequiresAcceptedRequestAndParticipant() {
        User seeker = user(SEEKER_EMAIL, LookingFor.NEED_ROOM);
        User host = user(HOST_EMAIL, LookingFor.HAVE_ROOM);
        User other = user(OTHER_EMAIL, LookingFor.NEED_ROOM);
        Listing listing = listing(host, ListingStatus.ACTIVE, (short) 1);
        MatchRequest accepted = request(seeker, host, listing, RequestStatus.ACCEPTED);

        when(userRepository.findByEmailIgnoreCase(SEEKER_EMAIL)).thenReturn(Optional.of(seeker));
        when(matchRequestRepository.findById(accepted.getId())).thenReturn(Optional.of(accepted));
        assertDoesNotThrow(() -> requestService.requireAcceptedChatAccess(SEEKER_EMAIL, accepted.getId()));

        when(userRepository.findByEmailIgnoreCase(OTHER_EMAIL)).thenReturn(Optional.of(other));
        ResponseStatusException nonParticipant = assertThrows(ResponseStatusException.class,
                () -> requestService.requireAcceptedChatAccess(OTHER_EMAIL, accepted.getId()));
        assertEquals(HttpStatus.FORBIDDEN, nonParticipant.getStatusCode());

        MatchRequest pending = request(seeker, host, listing, RequestStatus.PENDING);
        when(userRepository.findByEmailIgnoreCase(HOST_EMAIL)).thenReturn(Optional.of(host));
        when(matchRequestRepository.findById(pending.getId())).thenReturn(Optional.of(pending));

        ResponseStatusException notAccepted = assertThrows(ResponseStatusException.class,
                () -> requestService.requireAcceptedChatAccess(HOST_EMAIL, pending.getId()));
        assertEquals(HttpStatus.FORBIDDEN, notAccepted.getStatusCode());
    }

    // ---------- fixtures ----------

    private static User user(String email, LookingFor lookingFor) {
        return User.builder()
                .id(UUID.randomUUID())
                .email(email)
                .lookingFor(lookingFor)
                .build();
    }

    private static Listing listing(User owner, ListingStatus status, short spotsAvailable) {
        return Listing.builder()
                .id(UUID.randomUUID())
                .owner(owner)
                .title("Sunny room near metro")
                .status(status)
                .spotsAvailable(spotsAvailable)
                .build();
    }

    private static MatchRequest request(User from, User to, Listing listing, RequestStatus status) {
        return MatchRequest.builder()
                .id(UUID.randomUUID())
                .fromUser(from)
                .toUser(to)
                .listing(listing)
                .status(status)
                .introMessage("Hello")
                .createdAt(Instant.parse("2026-12-26T09:00:00Z"))
                .updatedAt(Instant.parse("2026-12-26T09:00:00Z"))
                .respondedAt(status == RequestStatus.PENDING ? null : Instant.parse("2026-12-26T09:30:00Z"))
                .build();
    }
}
