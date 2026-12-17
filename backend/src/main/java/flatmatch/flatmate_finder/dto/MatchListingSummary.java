package flatmatch.flatmate_finder.dto;

import flatmatch.flatmate_finder.entity.enums.RoomType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.util.UUID;

@Getter
@Builder(toBuilder = true)
public class MatchListingSummary {
    private final UUID id;
    private final String title;
    private final String locality;
    private final Integer rentPerPerson;
    private final RoomType roomType;
    private final LocalDate availableFrom;
    private final Short spotsAvailable;
    private final String photoUrl;
    private final Double distanceKm;

}