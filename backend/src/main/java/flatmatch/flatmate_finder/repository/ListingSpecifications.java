package flatmatch.flatmate_finder.repository;

import flatmatch.flatmate_finder.dto.ListingSearchCriteria;
import flatmatch.flatmate_finder.entity.Block;
import flatmatch.flatmate_finder.entity.Listing;
import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.Profile;
import flatmatch.flatmate_finder.entity.enums.ListingStatus;
import flatmatch.flatmate_finder.util.GeoUtils;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class ListingSpecifications {

    public static Specification<Listing> search(ListingSearchCriteria criteria, UUID meId) {
        return search(criteria, meId, null);
    }

    public static Specification<Listing> search(ListingSearchCriteria criteria, UUID meId, GeoUtils.BoundingBox bbox) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // only active listings
            predicates.add(cb.equal(root.get("status"), ListingStatus.ACTIVE));

            if (bbox != null) {
                predicates.add(cb.isNotNull(root.get("lat")));
                predicates.add(cb.isNotNull(root.get("lng")));
                predicates.add(cb.between(root.get("lat"), bbox.minLat(), bbox.maxLat()));
                if (!bbox.fullLongitudeRange()) {
                    if (bbox.wrapsAntimeridian()) {
                        predicates.add(cb.or(
                                cb.greaterThanOrEqualTo(root.get("lng"), bbox.minLng()),
                                cb.lessThanOrEqualTo(root.get("lng"), bbox.maxLng())
                        ));
                    } else {
                        predicates.add(cb.between(root.get("lng"), bbox.minLng(), bbox.maxLng()));
                    }
                }
            }

            if (criteria != null) {
                if (criteria.getCity() != null && !criteria.getCity().isBlank()) {
                    predicates.add(cb.like(cb.lower(root.get("city")), "%" + criteria.getCity().trim().toLowerCase() + "%"));
                }
                if (criteria.getLocality() != null && !criteria.getLocality().isBlank()) {
                    predicates.add(cb.like(cb.lower(root.get("locality")), "%" + criteria.getLocality().trim().toLowerCase() + "%"));
                }
                if (criteria.getMinRent() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("rentPerPerson"), criteria.getMinRent()));
                }
                if (criteria.getMaxRent() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("rentPerPerson"), criteria.getMaxRent()));
                }
                if (criteria.getRoomType() != null) {
                    predicates.add(cb.equal(root.get("roomType"), criteria.getRoomType()));
                }
                if (criteria.getFurnishing() != null) {
                    predicates.add(cb.equal(root.get("furnishing"), criteria.getFurnishing()));
                }
                if (criteria.getGenderAllowed() != null) {
                    predicates.add(cb.equal(root.get("genderAllowed"), criteria.getGenderAllowed()));
                }
                if (criteria.getAvailableBy() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("availableFrom"), criteria.getAvailableBy()));
                }

                // Optional host profile predicates (only added when requested)
                List<Predicate> profilePreds = new ArrayList<>();
                Subquery<UUID> profileSubquery = null;
                jakarta.persistence.criteria.Root<Profile> profileRoot = null;
                if (criteria.getOccupation() != null || criteria.getHostGender() != null) {
                    profileSubquery = query.subquery(UUID.class);
                    profileRoot = profileSubquery.from(Profile.class);
                    profileSubquery.select(profileRoot.get("userId"));
                    profilePreds.add(cb.equal(profileRoot.get("userId"), root.get("owner").get("id")));
                    if (criteria.getOccupation() != null) {
                        profilePreds.add(cb.equal(profileRoot.get("occupation"), criteria.getOccupation()));
                    }
                    if (criteria.getHostGender() != null) {
                        profilePreds.add(cb.equal(profileRoot.get("gender"), criteria.getHostGender()));
                    }
                    profileSubquery.where(profilePreds.toArray(new Predicate[0]));
                    predicates.add(cb.exists(profileSubquery));
                }

                // Optional host lifestyle preference predicates (only added when requested)
                boolean hasPrefFilter = criteria.getDiet() != null
                        || criteria.getSmoking() != null
                        || criteria.getDrinking() != null
                        || criteria.getSleepSchedule() != null
                        || criteria.getMinCleanliness() != null
                        || criteria.getMaxNoiseLevel() != null
                        || criteria.getGuests() != null
                        || criteria.getWorkMode() != null;
                if (hasPrefFilter) {
                    Subquery<UUID> prefSubquery = query.subquery(UUID.class);
                    var prefRoot = prefSubquery.from(Preferences.class);
                    List<Predicate> prefPreds = new ArrayList<>();
                    prefPreds.add(cb.equal(prefRoot.get("userId"), root.get("owner").get("id")));
                    if (criteria.getDiet() != null) {
                        prefPreds.add(cb.equal(prefRoot.get("diet"), criteria.getDiet()));
                    }
                    if (criteria.getSmoking() != null) {
                        prefPreds.add(cb.equal(prefRoot.get("smoking"), criteria.getSmoking()));
                    }
                    if (criteria.getDrinking() != null) {
                        prefPreds.add(cb.equal(prefRoot.get("drinking"), criteria.getDrinking()));
                    }
                    if (criteria.getSleepSchedule() != null) {
                        prefPreds.add(cb.equal(prefRoot.get("sleepSchedule"), criteria.getSleepSchedule()));
                    }
                    if (criteria.getMinCleanliness() != null) {
                        prefPreds.add(cb.greaterThanOrEqualTo(prefRoot.get("cleanliness"), criteria.getMinCleanliness()));
                    }
                    if (criteria.getMaxNoiseLevel() != null) {
                        prefPreds.add(cb.lessThanOrEqualTo(prefRoot.get("noiseLevel"), criteria.getMaxNoiseLevel()));
                    }
                    if (criteria.getGuests() != null) {
                        prefPreds.add(cb.equal(prefRoot.get("guests"), criteria.getGuests()));
                    }
                    if (criteria.getWorkMode() != null) {
                        prefPreds.add(cb.equal(prefRoot.get("workMode"), criteria.getWorkMode()));
                    }
                    prefSubquery.select(prefRoot.get("userId"));
                    prefSubquery.where(prefPreds.toArray(new Predicate[0]));
                    predicates.add(cb.exists(prefSubquery));
                }
            }

            // exclude blocked users if meId is provided
            if (meId != null) {
                Subquery<UUID> blockSubquery = query.subquery(UUID.class);
                var blockRoot = blockSubquery.from(Block.class);
                blockSubquery.select(blockRoot.get("id").get("blockedId"));
                blockSubquery.where(cb.equal(blockRoot.get("id").get("blockerId"), meId));

                Subquery<UUID> blockedBySubquery = query.subquery(UUID.class);
                var blockedByRoot = blockedBySubquery.from(Block.class);
                blockedBySubquery.select(blockedByRoot.get("id").get("blockerId"));
                blockedBySubquery.where(cb.equal(blockedByRoot.get("id").get("blockedId"), meId));

                predicates.add(cb.not(root.get("owner").get("id").in(blockSubquery)));
                predicates.add(cb.not(root.get("owner").get("id").in(blockedBySubquery)));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
