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
import flatmatch.flatmate_finder.entity.enums.RequestStatus;
import flatmatch.flatmate_finder.repository.BlockRepository;
import flatmatch.flatmate_finder.repository.ListingRepository;
import flatmatch.flatmate_finder.repository.MatchRequestRepository;
import flatmatch.flatmate_finder.repository.ProfileRepository;
import flatmatch.flatmate_finder.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RequestService {

    private static final int MAX_PAGE_SIZE = 50;

    private final MatchRequestRepository matchRequestRepository;
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final BlockRepository blockRepository;
    private final ProfileRepository profileRepository;
    private final UserLocationResolver locationResolver;

    // ---------- send ----------

    @Transactional
    public RequestResponse send(String email, SendRequest payload) {
        User sender = currentUser(email);
        if (locationResolver.effectiveLookingFor(sender) != LookingFor.NEED_ROOM) {
            throw forbidden("Only seekers can send room requests");
        }
        if (payload == null || payload.getListingId() == null) {
            throw bad("listingId is required");
        }

        Listing listing = listingRepository.findById(payload.getListingId())
                .orElseThrow(() -> notFound("Listing not found"));
        if (listing.getOwner() == null || listing.getOwner().getId() == null) {
            throw notFound("Host not found");
        }
        User receiver = userRepository.findById(listing.getOwner().getId())
                .orElseThrow(() -> notFound("Host not found"));

        if (sender.getId().equals(receiver.getId())) {
            throw bad("You cannot send a request for your own listing");
        }
        if (blockRepository.existsBetween(sender.getId(), receiver.getId())) {
            throw forbidden("Requests are not allowed between these users");
        }
        requireAvailable(listing);

        boolean duplicate = matchRequestRepository.existsForParticipantsAndListingWithStatus(
                sender.getId(), receiver.getId(), listing.getId(), RequestStatus.PENDING);
        if (duplicate) {
            throw conflict("A pending request already exists for this listing");
        }

        MatchRequest request = MatchRequest.builder()
                .fromUser(sender)
                .toUser(receiver)
                .listing(listing)
                .status(RequestStatus.PENDING)
                .introMessage(blankToNull(payload.getMessage()))
                .build();
        try {
            request = matchRequestRepository.saveAndFlush(request);
        } catch (DataIntegrityViolationException ex) {
            // The partial unique index catches concurrent duplicate sends.
            throw conflict("A pending request already exists for this listing");
        }
        return toResponse(request, profileRepository.findById(sender.getId()).orElse(null));
    }

    // ---------- respond ----------

    @Transactional
    public RequestResponse accept(String email, UUID requestId) {
        User recipient = currentUser(email);
        MatchRequest request = findRequest(requestId);
        requireRecipient(request, recipient);
        requirePending(request);

        UUID senderId = request.getFromUser() != null ? request.getFromUser().getId() : null;
        if (senderId == null) {
            throw conflict("Request does not reference a valid sender");
        }
        if (blockRepository.existsBetween(senderId, recipient.getId())) {
            throw forbidden("Requests are not allowed between these users");
        }

        Listing listing = request.getListing();
        if (listing == null || listing.getOwner() == null
                || !recipient.getId().equals(listing.getOwner().getId())) {
            throw conflict("Request does not reference a valid listing for this host");
        }
        requireAvailable(listing);

        request.setStatus(RequestStatus.ACCEPTED);
        request.setRespondedAt(Instant.now());
        return toResponse(matchRequestRepository.saveAndFlush(request), senderProfile(request));
    }

    @Transactional
    public RequestResponse decline(String email, UUID requestId) {
        User recipient = currentUser(email);
        MatchRequest request = findRequest(requestId);
        requireRecipient(request, recipient);
        requirePending(request);

        request.setStatus(RequestStatus.DECLINED);
        request.setRespondedAt(Instant.now());
        return toResponse(matchRequestRepository.saveAndFlush(request), senderProfile(request));
    }

    // ---------- list ----------

    @Transactional(readOnly = true)
    public PageResponse<RequestResponse> incoming(String email, int page, int size) {
        User me = currentUser(email);
        if (locationResolver.effectiveLookingFor(me) != LookingFor.HAVE_ROOM) {
            throw forbidden("Only hosts can receive room requests");
        }
        Page<MatchRequest> requests = matchRequestRepository.findIncoming(me.getId(), pageable(page, size));
        return toPageResponse(requests);
    }

    @Transactional(readOnly = true)
    public PageResponse<RequestResponse> outgoing(String email, int page, int size) {
        User me = currentUser(email);
        Page<MatchRequest> requests = matchRequestRepository.findOutgoing(me.getId(), pageable(page, size));
        return toPageResponse(requests);
    }

    // ---------- chat gate ----------

    @Transactional(readOnly = true)
    public void requireAcceptedChatAccess(String email, UUID requestId) {
        User me = currentUser(email);
        MatchRequest request = findRequest(requestId);
        boolean participant = (request.getFromUser() != null
                && me.getId().equals(request.getFromUser().getId()))
                || (request.getToUser() != null
                && me.getId().equals(request.getToUser().getId()));
        if (!participant) {
            throw forbidden("You are not part of this request");
        }
        if (request.getStatus() != RequestStatus.ACCEPTED) {
            throw forbidden("Chat is only available for accepted requests");
        }
    }

    // ---------- helpers ----------

    private User currentUser(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
        }
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in"));
    }

    private MatchRequest findRequest(UUID requestId) {
        if (requestId == null) {
            throw bad("Request id is required");
        }
        return matchRequestRepository.findById(requestId)
                .orElseThrow(() -> notFound("Request not found"));
    }

    private static void requireRecipient(MatchRequest request, User user) {
        if (request.getToUser() == null || !user.getId().equals(request.getToUser().getId())) {
            throw forbidden("Only the recipient can respond to this request");
        }
    }

    private static void requirePending(MatchRequest request) {
        if (request.getStatus() != RequestStatus.PENDING) {
            throw conflict("Only pending requests can be updated");
        }
    }

    private static void requireAvailable(Listing listing) {
        if (listing.getStatus() != ListingStatus.ACTIVE
                || listing.getSpotsAvailable() == null
                || listing.getSpotsAvailable() <= 0) {
            throw conflict("Listing is not active or has no available spots");
        }
    }

    private static PageRequest pageable(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE));
    }

    private static String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Profile senderProfile(MatchRequest request) {
        if (request.getFromUser() == null || request.getFromUser().getId() == null) {
            return null;
        }
        return profileRepository.findById(request.getFromUser().getId()).orElse(null);
    }

    private PageResponse<RequestResponse> toPageResponse(Page<MatchRequest> requests) {
        List<MatchRequest> content = requests.getContent();
        Set<UUID> senderIds = content.stream()
                .map(request -> request.getFromUser() != null ? request.getFromUser().getId() : null)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<UUID, Profile> profiles = senderIds.isEmpty()
                ? Map.of()
                : profileRepository.findAllById(senderIds).stream()
                        .collect(Collectors.toMap(Profile::getUserId, Function.identity()));
        List<RequestResponse> mapped = content.stream()
                .map(request -> {
                    UUID senderId = request.getFromUser() != null
                            ? request.getFromUser().getId()
                            : null;
                    return toResponse(request, senderId != null ? profiles.get(senderId) : null);
                })
                .toList();
        return PageResponse.of(requests, mapped);
    }

    private RequestResponse toResponse(MatchRequest request, Profile senderProfile) {
        return RequestResponse.builder()
                .id(request.getId())
                .listingId(request.getListing() != null ? request.getListing().getId() : null)
                .listingTitle(request.getListing() != null ? request.getListing().getTitle() : null)
                .senderId(request.getFromUser() != null ? request.getFromUser().getId() : null)
                .senderName(senderProfile != null ? senderProfile.getName() : null)
                .senderPhotoUrl(senderProfile != null ? senderProfile.getPhotoUrl() : null)
                .senderAge(senderProfile != null ? senderProfile.getAge() : null)
                .senderOccupation(senderProfile != null ? senderProfile.getOccupation() : null)
                .senderEmailVerified(request.getFromUser() != null
                        && request.getFromUser().isEmailVerified())
                .receiverId(request.getToUser() != null ? request.getToUser().getId() : null)
                .message(request.getIntroMessage())
                .status(request.getStatus())
                .createdAt(request.getCreatedAt())
                .updatedAt(request.getUpdatedAt())
                .respondedAt(request.getRespondedAt())
                .build();
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException forbidden(String message) {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, message);
    }

    private static ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
