package flatmatch.flatmate_finder.repository;

import flatmatch.flatmate_finder.entity.MatchRequest;
import flatmatch.flatmate_finder.entity.enums.RequestStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface MatchRequestRepository extends JpaRepository<MatchRequest, UUID> {

    @Query("""
            select count(r) > 0 from MatchRequest r
            where r.fromUser.id = :fromUserId
              and r.toUser.id = :toUserId
              and r.listing.id = :listingId
              and r.status = :status
            """)
    boolean existsForParticipantsAndListingWithStatus(
            @Param("fromUserId") UUID fromUserId,
            @Param("toUserId") UUID toUserId,
            @Param("listingId") UUID listingId,
            @Param("status") RequestStatus status);

    @EntityGraph(attributePaths = {"fromUser", "toUser", "listing"})
    @Query("""
            select r from MatchRequest r
            where r.toUser.id = :userId
            order by r.createdAt desc, r.id desc
            """)
    Page<MatchRequest> findIncoming(@Param("userId") UUID userId, Pageable pageable);

    @EntityGraph(attributePaths = {"fromUser", "toUser", "listing"})
    @Query("""
            select r from MatchRequest r
            where r.fromUser.id = :userId
            order by r.createdAt desc, r.id desc
            """)
    Page<MatchRequest> findOutgoing(@Param("userId") UUID userId, Pageable pageable);
}
