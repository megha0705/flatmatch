package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.ListingRequest;
import flatmatch.flatmate_finder.dto.ListingResponse;
import flatmatch.flatmate_finder.entity.Listing;
import flatmatch.flatmate_finder.entity.User;
import flatmatch.flatmate_finder.entity.enums.ListingGender;
import flatmatch.flatmate_finder.entity.enums.ListingStatus;
import flatmatch.flatmate_finder.entity.enums.LookingFor;
import flatmatch.flatmate_finder.entity.enums.RoomType;
import flatmatch.flatmate_finder.repository.BlockRepository;
import flatmatch.flatmate_finder.repository.ListingRepository;
import flatmatch.flatmate_finder.repository.ProfileRepository;
import flatmatch.flatmate_finder.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ListingModePermissionTest {

    private static final String EMAIL = "user@example.com";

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

    private User stubUser(LookingFor mode) {
        User user = User.builder()
                .id(UUID.randomUUID())
                .email(EMAIL)
                .emailVerified(true)
                .build();
        when(userRepository.findByEmailIgnoreCase(EMAIL)).thenReturn(Optional.of(user));
        when(locationResolver.effectiveLookingFor(user)).thenReturn(mode);
        return user;
    }

    private static ListingRequest listingRequest() {
        return new ListingRequest(
                "Sunny room",
                "Close to metro",
                "Bengaluru",
                "Indiranagar",
                "Near 100ft road",
                12.9784,
                77.6408,
                18000,
                40000,
                RoomType.PRIVATE_ROOM,
                null,
                ListingGender.ANY,
                null,
                null,
                List.of("Wi-Fi"),
                LocalDate.now().plusDays(5)
        );
    }

    @Test
    void seekerCannotCreateListing() {
        stubUser(LookingFor.NEED_ROOM);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> listingService.create(EMAIL, listingRequest(), List.of()));

        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        verifyNoInteractions(listingRepository, imageStorageService);
    }

    @Test
    void seekerCannotUpdateListing() {
        stubUser(LookingFor.NEED_ROOM);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> listingService.update(UUID.randomUUID(), EMAIL, listingRequest()));

        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        verifyNoInteractions(listingRepository);
    }

    @Test
    void hostCanCreateListing() {
        User host = stubUser(LookingFor.HAVE_ROOM);
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));

        ListingResponse response = listingService.create(EMAIL, listingRequest(), List.of());

        assertEquals("Sunny room", response.getTitle());
        assertEquals(12.9784, response.getLat());
        assertEquals(77.6408, response.getLng());
        verify(listingRepository).save(any(Listing.class));
    }

    @Test
    void hostCanUpdateOwnedListing() {
        User host = stubUser(LookingFor.HAVE_ROOM);
        Listing listing = Listing.builder()
                .id(UUID.randomUUID())
                .owner(host)
                .title("Old title")
                .city("Bengaluru")
                .locality("Indiranagar")
                .lat(12.97)
                .lng(77.60)
                .rentPerPerson(15000)
                .roomType(RoomType.PRIVATE_ROOM)
                .availableFrom(LocalDate.now().plusDays(2))
                .status(ListingStatus.ACTIVE)
                .build();
        when(listingRepository.findById(listing.getId())).thenReturn(Optional.of(listing));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(host));

        ListingResponse response = listingService.update(listing.getId(), EMAIL, listingRequest());

        assertEquals("Sunny room", response.getTitle());
        assertEquals(12.9784, listing.getLat());
        assertEquals(77.6408, listing.getLng());
    }
}
