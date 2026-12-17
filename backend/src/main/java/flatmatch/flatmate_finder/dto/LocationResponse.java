package flatmatch.flatmate_finder.dto;

import flatmatch.flatmate_finder.entity.enums.LookingFor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class LocationResponse {

    private final LookingFor lookingFor;
    private final String city;
    private final Double latitude;
    private final Double longitude;
    private final Integer radiusKm;
    private final boolean locationConfigured;
}
