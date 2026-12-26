package flatmatch.flatmate_finder.dto;

import flatmatch.flatmate_finder.entity.enums.Occupation;
import flatmatch.flatmate_finder.entity.enums.RequestStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Builder
public class RequestResponse {

    private final UUID id;
    private final UUID listingId;
    private final String listingTitle;
    private final UUID senderId;
    private final String senderName;
    private final String senderPhotoUrl;
    private final Short senderAge;
    private final Occupation senderOccupation;
    private final boolean senderEmailVerified;
    private final UUID receiverId;
    private final String message;
    private final RequestStatus status;
    private final Instant createdAt;
    private final Instant updatedAt;
    private final Instant respondedAt;
}
