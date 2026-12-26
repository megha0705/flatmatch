package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.*;
import flatmatch.flatmate_finder.entity.Listing;
import flatmatch.flatmate_finder.entity.ListingPhoto;
import flatmatch.flatmate_finder.entity.Profile;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.ListingStatus;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.repository.*;
import flatmatch.flatmate_finder.util.CommuteUtils;
import flatmatch.flatmate_finder.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ListingService {

    private static final int MAX_ACTIVE_LISTINGS = 5;
    private static final int MAX_PHOTOS = 10;
    private static final String PHOTO_FOLDER = "flatmate/listings";

    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final BlockRepository blockRepository;
    private final ImageStorageService images;
    private final UserLocationResolver locationResolver;

    // ---------- create ----------

    @Transactional
    public ListingResponse create(String email, ListingRequest req, List<MultipartFile> files) {
        User me = currentUser(email);
        requireHostMode(me);

        if ((req.getLat() == null) != (req.getLng() == null)) {
            throw bad("Provide both lat and lng, or neither");
        }
        //zone we should get from user's browser
        if (req.getAvailableFrom().isBefore(LocalDate.now(ZoneId.of("Asia/Kolkata")))) {
            throw bad("availableFrom cannot be in the past");
        }
        ensureUnderActiveLimit(me.getId());

        List<MultipartFile> photos = nonEmpty(files);
        if (photos.size() > MAX_PHOTOS) {
            throw bad("You can upload at most " + MAX_PHOTOS + " photos");
        }

        Listing listing = Listing.builder().owner(me).build();
        apply(listing, req);
        attachPhotos(listing, photos);
        listingRepository.save(listing);
        return toResponse(listing, me.getId());
    }

    // ---------- read ----------

    @Transactional(readOnly = true)
    public ListingResponse get(UUID id, String email) {
        User me = currentUser(email);
        Listing listing = listingRepository.findById(id).orElseThrow(ListingService::notFound);

        UUID ownerId = listing.getOwner().getId();
        boolean mine = ownerId.equals(me.getId());
        // other people only see active listings, and never across a block (404, not 403)
        if (!mine && (listing.getStatus() != ListingStatus.ACTIVE
                || blockRepository.existsBetween(me.getId(), ownerId))) {
            throw notFound();
        }
        LookingFor mode = locationResolver.effectiveLookingFor(me);
        Double refLat = mode == LookingFor.NEED_ROOM ? me.getSeekerLatitude() : null;
        Double refLng = mode == LookingFor.NEED_ROOM ? me.getSeekerLongitude() : null;
        Profile myProfile = profileRepository.findById(me.getId()).orElse(null);
        Double workLat = commuteLat(myProfile);
        Double workLng = commuteLng(myProfile, workLat);
        // Detail view is authenticated, so it may show the host's exact pin.
        // List endpoints keep returning only the stable approximate area.
        return toResponse(listing, me.getId(), refLat, refLng, true, workLat, workLng);
    }

    @Transactional(readOnly = true)
    public PageResponse<ListingResponse> search(ListingSearchCriteria criteria,
                                                String email, Pageable pageable) {
        return search(criteria, email, pageable, "newest", "desc");
    }

    @Transactional(readOnly = true)
    public PageResponse<ListingResponse> search(ListingSearchCriteria criteria,
                                                String email, Pageable pageable,
                                                String sort, String direction) {
        User me = email != null ? currentUser(email) : null;
        UUID meId = me != null ? me.getId() : null;
        if (criteria != null && criteria.getMinRent() != null && criteria.getMaxRent() != null
                && criteria.getMinRent() > criteria.getMaxRent()) {
            throw bad("minRent cannot be greater than maxRent");
        }
        if (criteria != null && (criteria.getLat() == null) != (criteria.getLng() == null)) {
            throw bad("Provide both lat and lng, or neither");
        }

        LookingFor myMode = me != null ? locationResolver.effectiveLookingFor(me) : null;
        Profile myProfile = me != null ? profileRepository.findById(me.getId()).orElse(null) : null;
        Double workLat = commuteLat(myProfile);
        Double workLng = commuteLng(myProfile, workLat);
        GeoFilter geo = resolveGeoFilter(criteria, me, myMode);
        if (geo != null) {
            GeoUtils.BoundingBox bbox = GeoUtils.boundingBox(geo.lat(), geo.lng(), geo.radiusKm());
            List<Listing> candidates = listingRepository.findAll(
                    ListingSpecifications.search(criteria, meId, bbox), pageable.getSort());

            List<Listing> inRadius = new ArrayList<>(candidates.stream()
                    .filter(l -> l.hasLocation()
                            && GeoUtils.haversineKm(geo.lat(), geo.lng(), l.getLat(), l.getLng()) <= geo.radiusKm())
                    .toList());

            boolean hasCommute = CommuteUtils.hasValidCoordinates(workLat, workLng);
            Map<UUID, Double> commuteDistances = hasCommute
                    ? computeDistances(inRadius, workLat, workLng)
                    : Map.of();
            Map<UUID, Double> refDistances = hasCommute
                    ? Map.of()
                    : computeDistances(inRadius, geo.lat(), geo.lng());
            DistanceCache cache = new DistanceCache(commuteDistances, refDistances);

            if ("distance".equalsIgnoreCase(sort)) {
                Map<UUID, Double> sortDistances = hasCommute ? commuteDistances : refDistances;
                Comparator<Listing> byDistance = Comparator
                        .comparingDouble((Listing l) -> sortDistances.getOrDefault(
                                l.getId(), Double.POSITIVE_INFINITY))
                        .thenComparing(Listing::getId);
                if ("desc".equalsIgnoreCase(direction)) {
                    byDistance = byDistance.reversed();
                }
                inRadius.sort(byDistance);
            }

            int total = inRadius.size();
            int pageNum = pageable.getPageNumber();
            int pageSize = pageable.getPageSize();
            int from = (int) Math.min((long) pageNum * pageSize, total);
            int to = Math.min(from + pageSize, total);
            int totalPages = (int) Math.ceil(total / (double) pageSize);

            List<Listing> slice = inRadius.subList(from, to);
            return new PageResponse<>(
                    toResponses(slice, meId, geo.lat(), geo.lng(), false, workLat, workLng, cache),
                    pageNum, pageSize, total, totalPages);
        }

        Double refLat = myMode == LookingFor.NEED_ROOM && me != null ? me.getSeekerLatitude() : null;
        Double refLng = myMode == LookingFor.NEED_ROOM && me != null ? me.getSeekerLongitude() : null;
        boolean hasCommute = CommuteUtils.hasValidCoordinates(workLat, workLng);
        // City/cross-city searches can still rank by straight-line commute distance when a
        // commute anchor or seeker search center is available.
        if ("distance".equalsIgnoreCase(sort)
                && (hasCommute || (refLat != null && refLng != null))) {
            List<Listing> candidates = new ArrayList<>(listingRepository.findAll(
                    ListingSpecifications.search(criteria, meId, null), pageable.getSort()));
            Map<UUID, Double> commuteDistances = hasCommute
                    ? computeDistances(candidates, workLat, workLng)
                    : Map.of();
            Map<UUID, Double> refDistances = hasCommute
                    ? Map.of()
                    : computeDistances(candidates, refLat, refLng);
            Map<UUID, Double> sortDistances = hasCommute ? commuteDistances : refDistances;
            Comparator<Listing> byDistance = Comparator
                    .comparingDouble((Listing l) -> sortDistances.getOrDefault(
                            l.getId(), Double.POSITIVE_INFINITY))
                    .thenComparing(Listing::getId);
            if ("desc".equalsIgnoreCase(direction)) {
                byDistance = byDistance.reversed();
            }
            candidates.sort(byDistance);

            int total = candidates.size();
            int pageNum = pageable.getPageNumber();
            int pageSize = pageable.getPageSize();
            int from = (int) Math.min((long) pageNum * pageSize, total);
            int to = Math.min(from + pageSize, total);
            int totalPages = (int) Math.ceil(total / (double) pageSize);
            List<Listing> slice = candidates.subList(from, to);
            DistanceCache cache = new DistanceCache(commuteDistances, refDistances);
            return new PageResponse<>(
                    toResponses(slice, meId, refLat, refLng, false, workLat, workLng, cache),
                    pageNum, pageSize, total, totalPages);
        }
        Page<Listing> page = listingRepository.findAll(
                ListingSpecifications.search(criteria, meId, null), pageable);
        return PageResponse.of(page, toResponses(page.getContent(), meId, refLat, refLng,
                false, workLat, workLng));
    }

    private static Map<UUID, Double> computeDistances(List<Listing> listings, Double originLat, Double originLng) {
        Map<UUID, Double> distances = new HashMap<>();
        for (Listing listing : listings) {
            Double distance = CommuteUtils.straightLineDistanceKm(
                    originLat, originLng, listing.getLat(), listing.getLng());
            if (distance != null) {
                distances.put(listing.getId(), distance);
            }
        }
        return distances;
    }

    private static Double commuteLat(Profile profile) {
        return profile != null && profile.getWorkLat() != null ? profile.getWorkLat() : null;
    }

    private static Double commuteLng(Profile profile, Double workLat) {
        if (profile == null || workLat == null) return null;
        return CommuteUtils.hasValidCoordinates(workLat, profile.getWorkLng())
                ? profile.getWorkLng()
                : null;
    }

    private record GeoFilter(double lat, double lng, double radiusKm) {
    }

    private record DistanceCache(Map<UUID, Double> commuteKm, Map<UUID, Double> refKm) {
        private static final DistanceCache EMPTY = new DistanceCache(Map.of(), Map.of());
    }

    private GeoFilter resolveGeoFilter(ListingSearchCriteria criteria, User me, LookingFor myMode) {
        Integer savedRadius = myMode == LookingFor.NEED_ROOM && me != null
                ? me.getSeekerRadiusKm()
                : null;

        if (criteria != null && criteria.getLat() != null && criteria.getLng() != null) {
            int radius = criteria.getRadiusKm() != null
                    ? criteria.getRadiusKm()
                    : (savedRadius != null ? savedRadius : GeoUtils.DEFAULT_RADIUS_KM);
            validateRadius(radius);
            return new GeoFilter(criteria.getLat(), criteria.getLng(), radius);
        }

        if (criteria != null && criteria.getRadiusKm() != null) {
            if (me == null || myMode != LookingFor.NEED_ROOM
                    || me.getSeekerLatitude() == null || me.getSeekerLongitude() == null) {
                throw bad("Provide lat and lng when filtering by radiusKm");
            }
            validateRadius(criteria.getRadiusKm());
            return new GeoFilter(me.getSeekerLatitude(), me.getSeekerLongitude(), criteria.getRadiusKm());
        }

        boolean explicitDisable = criteria != null && Boolean.FALSE.equals(criteria.getUseMyLocation());
        boolean explicitUseSaved = criteria != null && Boolean.TRUE.equals(criteria.getUseMyLocation());
        boolean hasCityOverride = criteria != null && criteria.getCity() != null && !criteria.getCity().isBlank();

        if (!explicitDisable && me != null && myMode == LookingFor.NEED_ROOM
                && me.getSeekerLatitude() != null && me.getSeekerLongitude() != null) {
            boolean isSeekerDefault = !hasCityOverride;
            if (explicitUseSaved || isSeekerDefault) {
                int radius = savedRadius != null ? savedRadius : GeoUtils.DEFAULT_RADIUS_KM;
                return new GeoFilter(me.getSeekerLatitude(), me.getSeekerLongitude(), radius);
            }
        }
        return null;
    }

    private static void validateRadius(int radiusKm) {
        if (radiusKm < 1 || radiusKm > 100) {
            throw bad("radiusKm must be between 1 and 100");
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<ListingResponse> mine(String email, Pageable pageable) {
        User me = currentUser(email);
        Page<Listing> page = listingRepository.findByOwnerId(me.getId(), pageable);
        return PageResponse.of(page, toResponses(page.getContent(), me.getId()));
    }
    @Transactional
    public ListingResponse update(UUID id, String email, ListingRequest req) {
        User me = currentUser(email);
        requireHostMode(me);
        Listing listing = findOwned(id, me.getId());
        validateCoordinates(req);
        apply(listing, req);            // photos are managed through their own endpoints
        return toResponse(listing, me.getId());
    }

    @Transactional
    public ListingResponse updateStatus(UUID id, String email, ListingStatus status) {
        User me = currentUser(email);
        Listing listing = findOwned(id, me.getId());
        if (status == ListingStatus.ACTIVE && listing.getStatus() != ListingStatus.ACTIVE) {
            ensureUnderActiveLimit(me.getId());
        }
        listing.setStatus(status);
        return toResponse(listing, me.getId());
    }

    @Transactional
    public void delete(UUID id, String email) {
        User me = currentUser(email);
        Listing listing = findOwned(id, me.getId());

        List<String> publicIds = listing.getPhotos().stream().map(ListingPhoto::getPublicId).toList();
        listingRepository.delete(listing);
        // only remove the images from Cloudinary once the database delete has committed
        runAfterCommit(() -> images.deleteQuietly(publicIds));
    }

    // ---------- photos ----------

    @Transactional
    public ListingResponse addPhotos(UUID id, String email, List<MultipartFile> files) {
        User me = currentUser(email);
        Listing listing = findOwned(id, me.getId());

        List<MultipartFile> photos = nonEmpty(files);
        if (photos.isEmpty()) {
            throw bad("No photos provided");
        }
        if (listing.getPhotos().size() + photos.size() > MAX_PHOTOS) {
            throw bad("A listing can have at most " + MAX_PHOTOS + " photos");
        }

        attachPhotos(listing, photos);
        listingRepository.saveAndFlush(listing);   // flush so the new photos get their ids
        return toResponse(listing, me.getId());
    }

    @Transactional
    public ListingResponse deletePhoto(UUID listingId, UUID photoId, String email) {
        User me = currentUser(email);
        Listing listing = findOwned(listingId, me.getId());

        ListingPhoto photo = listing.getPhotos().stream()
                .filter(p -> p.getId().equals(photoId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found"));

        listing.getPhotos().remove(photo);          // orphanRemoval deletes the row
        String publicId = photo.getPublicId();
        runAfterCommit(() -> images.deleteQuietly(Collections.singletonList(publicId)));
        return toResponse(listing, me.getId());
    }

    // ---------- helpers ----------

    /** Uploads to Cloudinary and adds the photos to the listing. */
    private void attachPhotos(Listing listing, List<MultipartFile> files) {
        if (files.isEmpty()) return;

        List<StoredImage> stored = images.uploadAll(files, PHOTO_FOLDER);

        // if the database transaction fails, remove what we just uploaded
        List<String> uploadedIds = stored.stream().map(StoredImage::getPublicId).toList();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    images.deleteQuietly(uploadedIds);
                }
            }
        });

        int next = listing.getPhotos().stream().mapToInt(p -> p.getPosition()).max().orElse(-1) + 1;
        for (int i = 0; i < stored.size(); i++) {
            StoredImage image = stored.get(i);
            listing.addPhoto(ListingPhoto.builder()
                    .url(image.getUrl())
                    .publicId(image.getPublicId())
                    .position((short) (next + i))
                    .build());
        }
    }

    private static void runAfterCommit(Runnable task) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                task.run();
            }
        });
    }

    private static List<MultipartFile> nonEmpty(List<MultipartFile> files) {
        if (files == null) return List.of();
        return files.stream().filter(f -> f != null && !f.isEmpty()).toList();
    }

    private void requireHostMode(User user) {
        if (locationResolver.effectiveLookingFor(user) != LookingFor.HAVE_ROOM) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only hosts can create or update listings");
        }
    }

    private User currentUser(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
        }
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in"));
    }

    private Listing findOwned(UUID id, UUID userId) {
        Listing listing = listingRepository.findById(id).orElseThrow(ListingService::notFound);
        if (!listing.getOwner().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your listing");
        }
        return listing;
    }

    private void ensureUnderActiveLimit(UUID userId) {
        if (listingRepository.countByOwnerIdAndStatus(userId, ListingStatus.ACTIVE) >= MAX_ACTIVE_LISTINGS) {
            throw bad("You can have at most " + MAX_ACTIVE_LISTINGS + " active listings");
        }
    }

    private static void validateCoordinates(ListingRequest r) {
        if ((r.getLat() == null) != (r.getLng() == null)) {
            throw bad("Provide both lat and lng, or neither");
        }
    }

    private void apply(Listing l, ListingRequest r) {
        l.setTitle(r.getTitle().trim());
        l.setDescription(blankToNull(r.getDescription()));
        l.setCity(r.getCity().trim());
        l.setLocality(r.getLocality().trim());
        l.setAddressHint(blankToNull(r.getAddressHint()));
        // store exact host pin server-side; non-owners receive a stable grid cell
        l.setLat(GeoUtils.round5(r.getLat()));
        l.setLng(GeoUtils.round5(r.getLng()));
        l.setRentPerPerson(r.getRentPerPerson());
        l.setDeposit(r.getDeposit());
        l.setRoomType(r.getRoomType());
        if (r.getFurnishing() != null) l.setFurnishing(r.getFurnishing());
        if (r.getGenderAllowed() != null) l.setGenderAllowed(r.getGenderAllowed());
        if (r.getCurrentFlatmates() != null) l.setCurrentFlatmates(r.getCurrentFlatmates());
        if (r.getSpotsAvailable() != null) l.setSpotsAvailable(r.getSpotsAvailable());
        if (r.getAmenities() != null) {
            l.setAmenities(r.getAmenities().stream()
                    .map(String::trim).filter(s -> !s.isEmpty()).distinct()
                    .collect(Collectors.toCollection(ArrayList::new)));
        }
        l.setAvailableFrom(r.getAvailableFrom());
    }

    private ListingResponse toResponse(Listing listing, UUID meId) {
        return toResponses(List.of(listing), meId, null, null, false, null, null, DistanceCache.EMPTY).get(0);
    }

    private ListingResponse toResponse(Listing listing, UUID meId, Double refLat, Double refLng) {
        return toResponse(listing, meId, refLat, refLng, false);
    }

    private ListingResponse toResponse(Listing listing, UUID meId, Double refLat, Double refLng,
                                       boolean exactPinAllowed) {
        return toResponse(listing, meId, refLat, refLng, exactPinAllowed, null, null);
    }

    private ListingResponse toResponse(Listing listing, UUID meId, Double refLat, Double refLng,
                                       boolean exactPinAllowed, Double workLat, Double workLng) {
        return toResponses(List.of(listing), meId, refLat, refLng, exactPinAllowed,
                workLat, workLng, DistanceCache.EMPTY).get(0);
    }

    // loads all owners and profiles with 2 queries, not 2 per listing
    private List<ListingResponse> toResponses(List<Listing> listings, UUID meId) {
        return toResponses(listings, meId, null, null, false, null, null, DistanceCache.EMPTY);
    }

    private List<ListingResponse> toResponses(List<Listing> listings, UUID meId, Double refLat, Double refLng) {
        return toResponses(listings, meId, refLat, refLng, false, null, null, DistanceCache.EMPTY);
    }

    private List<ListingResponse> toResponses(List<Listing> listings, UUID meId, Double refLat, Double refLng,
                                              boolean exactPinAllowed) {
        return toResponses(listings, meId, refLat, refLng, exactPinAllowed, null, null, DistanceCache.EMPTY);
    }

    private List<ListingResponse> toResponses(List<Listing> listings, UUID meId, Double refLat, Double refLng,
                                              boolean exactPinAllowed, Double workLat, Double workLng) {
        return toResponses(listings, meId, refLat, refLng, exactPinAllowed, workLat, workLng, DistanceCache.EMPTY);
    }

    private List<ListingResponse> toResponses(List<Listing> listings, UUID meId, Double refLat, Double refLng,
                                              boolean exactPinAllowed, Double workLat, Double workLng,
                                              DistanceCache cache) {
        Set<UUID> ownerIds = listings.stream()
                .map(l -> l.getOwner().getId()).collect(Collectors.toSet());
        Map<UUID, User> users = userRepository.findAllById(ownerIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        Map<UUID, Profile> profiles = profileRepository.findAllById(ownerIds).stream()
                .collect(Collectors.toMap(Profile::getUserId, Function.identity()));

        return listings.stream().map(l -> {
            UUID ownerId = l.getOwner().getId();
            User owner = users.get(ownerId);
            Profile profile = profiles.get(ownerId);
            boolean ownedByMe = ownerId.equals(meId);

            Double responseLat = l.getLat();
            Double responseLng = l.getLng();
            if (!exactPinAllowed && !ownedByMe && l.hasLocation()) {
                double[] approx = GeoUtils.approximateGridCell(l.getLat(), l.getLng());
                responseLat = approx[0];
                responseLng = approx[1];
            }

            Double rawCommute = null;
            if (CommuteUtils.hasValidCoordinates(workLat, workLng) && l.hasLocation()) {
                rawCommute = cache.commuteKm().containsKey(l.getId())
                        ? cache.commuteKm().get(l.getId())
                        : CommuteUtils.straightLineDistanceKm(workLat, workLng, l.getLat(), l.getLng());
            }
            Double rawReference = null;
            if (rawCommute == null && refLat != null && refLng != null && l.hasLocation()) {
                rawReference = cache.refKm().containsKey(l.getId())
                        ? cache.refKm().get(l.getId())
                        : CommuteUtils.straightLineDistanceKm(refLat, refLng, l.getLat(), l.getLng());
            }
            Double commuteDistanceKm = roundDistance(rawCommute);
            Double distanceKm = commuteDistanceKm != null ? commuteDistanceKm : roundDistance(rawReference);

            return new ListingResponse(
                    l.getId(), l.getTitle(), l.getDescription(), l.getCity(), l.getLocality(),
                    l.getAddressHint(), responseLat, responseLng, l.getRentPerPerson(), l.getDeposit(),
                    l.getRoomType(), l.getFurnishing(), l.getGenderAllowed(),
                    l.getCurrentFlatmates(), l.getSpotsAvailable(), List.copyOf(l.getAmenities()),
                    l.getAvailableFrom(), l.getStatus(),
                    l.getPhotos().stream()
                            .map(p->new PhotoSummary(p.getId(), p.getUrl(), p.getPosition()))
                            .toList(),
                    new OwnerSummary(
                            ownerId,
                            profile != null ? profile.getName() : "Unknown",
                            owner != null && owner.isEmailVerified()),
                    ownedByMe,
                    l.getCreatedAt(),
                    distanceKm,
                    commuteDistanceKm);
        }).toList();
    }

    private static Double roundDistance(Double km) {
        return km == null || !Double.isFinite(km) ? null : Math.round(km * 10.0) / 10.0;
    }

    private static Double round(Double v) {
        return v == null ? null : Math.round(v * 1000.0) / 1000.0;
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found");
    }
}